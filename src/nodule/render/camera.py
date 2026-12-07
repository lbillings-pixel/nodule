"""Render the polished cut face: orthographic camera + a standard light (GPU).

Physics in cuda/camera.cu (header comment). One engine, two speeds (ADR 0007
section 1): a preview is the same call at k times larger pixels and k^2 times
more samples per pixel, so it has the same expected image as the full render
box-averaged k x k (`View.coarser`; checked in tests/test_render_gpu.py).

Materials are an optical table indexed 0 host, 1 tube core, 2.. band materials,
with band material = profile[floor(t / dt)]. Every coefficient is `effective`
until ADR 0007 section 3 maps agatesim fields to it; n = 1.54 is `physical`
(bulk chalcedony 1.53-1.539 [@lorenzi2022; @white1961]). Output is linear
radiance; `reflectance_factor` divides by a white Lambertian standard under the
same light (section 2) and `srgb` encodes it with no tone curve.
"""

# pyright: basic

from __future__ import annotations

import math
import time
from dataclasses import dataclass
from enum import IntFlag
from typing import TYPE_CHECKING, Literal

import numpy as np
from numpy.typing import ArrayLike, NDArray

from nodule.render import _gpu
from nodule.render.scene import DeviceScene
from nodule.render.tgrid import GrowthGrid

if TYPE_CHECKING:
    from nodule.render.shift import DeviceShift
    from nodule.render.voidgpu import DeviceVoid

N_CHALCEDONY = 1.54  # physical: bulk chalcedony 1.53-1.539 [@lorenzi2022; @white1961]
F32 = NDArray[np.float32]
F64 = NDArray[np.float64]


class Flag(IntFlag):
    """Kernel switches: negative controls and check modes (cuda/camera.cu)."""

    NO_BACKWARD_MAP = 1
    NO_RATIO_TRACKING = 2
    HOMOGENEOUS = 4  # material 0 everywhere, no geometry: the analytic checks
    NO_EXIT_N2 = 8
    NO_MIRROR = 16
    SCATTERED_ONLY = 32  # dome: drop light that escapes without a real collision
    NO_PHASE_WEIGHT = 64  # skip the per-channel phase-function weight (control)
    NEE_ONLY = 128  # disc: light sampling alone, weight 1 (a check)
    PHASE_ONLY = 256  # disc: phase sampling alone, weight 1 (a check)
    NO_MIS_WEIGHT = 512  # disc: both strategies at weight 1 (control: light counted twice)
    UNTRUNCATED_DRAWS = 1024  # draw from the whole lobes despite cut_deg (control)
    # An option, not a control: the back face index-matched and black, so light reaching
    # depth_mm going down is lost, as into the rest of a stone (ADR 0014; `effective`).
    BLACK_BOTTOM = 2048
    # An option (the sparkle view, ADR 0019 s.6.12 step 5): under the lamp, a path leaving
    # through the hollow's open mouth counts only if it never scattered (a glint: specular
    # turns at walls alone). Scattered light that reaches the small lamp that way is a
    # faint glow that phase sampling alone finds about once in a thousand paths, as
    # fireflies; it is left out (a bias, `effective`).
    MOUTH_GLINTS_ONLY = 4096
    # The scene's place row (`Materials.white`) is a banded jasper's faded row (ADR 0023,
    # `nodule.render.layerbake`): a sample that takes it keeps its own step's absorption
    # (and the layers' gain) and takes only the row's scattering and phase function. Off,
    # the row is white opal's and gives its own absorption too (ADR 0019 s.13).
    PLACE_ROW_SCATTER_ONLY = 8192


@dataclass(frozen=True)
class Materials:
    mua: F32  # (m, 3) absorption per mm at 450, 550, 650 nm
    mus: F32  # (m, 3) scattering per mm
    g: F32  # (m, 3) Henyey-Greenstein asymmetry of lobe a (the grain part)
    profile: NDArray[np.uint16]  # band material (from 0) per growth-time step
    dt: float  # growth-time step of `profile`
    f: F32  # (m, 3) share of mus in lobe b (pores and other near-isotropic scatterers)
    gb: F32  # (m, 3) asymmetry of lobe b
    # Forward-peak truncation (ADR 0007 amendment 4): scattering by less than cut_deg is
    # counted as no scattering. `effective`; 0 renders the full phase function.
    cut_deg: float = 0.0
    # Materials that vary along the bands (ADR 0016; shift.py). Per row (m, 4): the band's
    # translucency (-1: the row takes no shift) and its pigment absorption at gain 1, so a
    # sample's mua = mua[row] + (gain - 1) pigment. And the rows of the drift's table in
    # translucency (first, count; count 0: no drift), whose mus and phase a drifted sample
    # takes (their own mua is unused).
    along: F32 | None = None
    tr_rows: tuple[int, int] = (0, 0)
    # White opal's row (ADR 0019 s.13), which a stone sample takes with the scene's white
    # share as probability (`SceneArrays.white`); -1: none. Its along row, if any, is -1.
    # The place row: a banded jasper's faded row sits here instead (ADR 0023), taken for
    # its scattering alone (`Flag.PLACE_ROW_SCATTER_ONLY`).
    white: int = -1

    @classmethod
    def of(cls, mua: ArrayLike, mus: ArrayLike, g: ArrayLike,
           profile: ArrayLike = (0,), dt: float = 1.0,
           f: ArrayLike | None = None, gb: ArrayLike | None = None,
           cut_deg: float = 0.0, along: ArrayLike | None = None,
           tr_rows: tuple[int, int] = (0, 0), white: int = -1) -> Materials:  # fmt: skip
        """g, f, gb: (m,) for one value per material or (m, 3) per channel. Without f the
        phase function is one HG lobe (f = 0). mus, f, g, gb describe the full phase
        function; `cut_deg` truncates it (see `kept`)."""
        mua32 = np.atleast_2d(np.asarray(mua, np.float32))
        mus32 = np.atleast_2d(np.asarray(mus, np.float32))
        if mua32.shape != mus32.shape or mua32.shape[1] != 3:
            raise ValueError("mua, mus must be (m, 3)")

        def per_channel(v: ArrayLike | None, name: str) -> F32:
            a = np.zeros(len(mua32), np.float32) if v is None else np.asarray(v, np.float32)
            if a.ndim <= 1:
                a = np.atleast_1d(a)[:, None].repeat(3, 1)
            if a.shape != mua32.shape:
                raise ValueError(f"{name} must be (m,) or (m, 3) like mua")
            return np.ascontiguousarray(a)

        m = cls(
            mua=mua32, mus=mus32, g=per_channel(g, "g"),
            profile=np.atleast_1d(np.asarray(profile, np.uint16)), dt=dt,
            f=per_channel(f, "f"), gb=per_channel(gb, "gb"), cut_deg=float(cut_deg),
            along=None if along is None else np.ascontiguousarray(along, np.float32),
            tr_rows=(int(tr_rows[0]), int(tr_rows[1])), white=int(white),
        )  # fmt: skip
        if m.along is not None:
            if m.along.shape != (len(m.mua), 4):
                raise ValueError("along must be (m, 4): translucency, pigment mua x 3")
            if (m.along[:, 1:] < 0).any():
                raise ValueError("pigment absorption must be non-negative")
        first, count = m.tr_rows
        if count and (count < 2 or first < 2 or first + count > len(m.mua)):
            raise ValueError("the translucency table must be 2 or more rows inside the table")
        if m.white != -1:
            if not 2 <= m.white < len(m.mua) or first <= m.white < first + count:
                raise ValueError("the white row must be a stone row outside the drift's table")
            if m.along is not None and m.along[m.white, 0] >= 0:
                raise ValueError("the white row takes no shift (its along row -1)")
        if (m.mua < 0).any() or (m.mus < 0).any():
            raise ValueError("coefficients must be non-negative")
        if (m.f < 0).any() or (m.f > 1).any():
            raise ValueError("lobe share f must lie in [0, 1]")
        if (np.abs(m.g) >= 1).any() or (np.abs(m.gb) >= 1).any():
            raise ValueError("asymmetry must lie in (-1, 1)")
        if len(m.g) > 1 and int(m.profile.max()) + 2 >= len(m.g):
            raise ValueError("profile names a band material beyond the table (2 + id)")
        if not 0.0 <= m.cut_deg < 90.0:
            raise ValueError("cut_deg must lie in [0, 90)")
        return m

    @property
    def omc_cut(self) -> float:
        """1 - cos(cut_deg), accurate for small angles."""
        return 2.0 * math.sin(math.radians(self.cut_deg) / 2.0) ** 2

    def kept(self) -> tuple[F64, F64, F64, F64]:
        """(mus, f, x_a, x_b) after truncation: x = share of each lobe scattering by more
        than cut_deg; mus keeps only those shares, f is lobe b's part of what is kept. The
        kernel draws each lobe within its kept part and divides its density by x."""
        xa, xb = hg_kept(self.g, self.omc_cut), hg_kept(self.gb, self.omc_cut)
        f64 = self.f.astype(np.float64)
        share = (1 - f64) * xa + f64 * xb
        fk = np.divide(f64 * xb, share, out=np.zeros_like(share), where=share > 0)
        return self.mus * share, fk, xa, xb

    def phase_table(self) -> F32:
        """(m, 3 channels, {g_a, f, g_b, x_a, x_b, omc_cut}) as the kernel reads it
        (common.cuh phase_pdf_omc), f and x after truncation."""
        _, fk, xa, xb = self.kept()
        cut = np.full_like(xa, self.omc_cut)
        return np.ascontiguousarray(np.stack([self.g, fk, self.gb, xa, xb, cut], -1), np.float32)

    def phase(self, c: ArrayLike) -> F32:
        """Phase density per steradian, (m, 3) per scattering cosine c (scalar), of the
        kept (truncated) phase function: 0 within cut_deg of forward."""
        omc = 1.0 - float(np.asarray(c))
        _, fk, xa, xb = self.kept()
        if self.cut_deg > 0 and omc <= self.omc_cut:
            return np.zeros_like(self.g)
        return ((1 - fk) * hg_density(self.g, omc) / xa
                + fk * hg_density(self.gb, omc) / xb).astype(np.float32)  # fmt: skip


def hg_density(g: ArrayLike, omc: ArrayLike) -> F64:
    """Henyey-Greenstein density per steradian at 1 - cos = omc."""
    g64 = np.asarray(g, np.float64)
    om = np.asarray(omc, np.float64)
    return (1 - g64**2) / (4 * math.pi * ((1 - g64) ** 2 + 2 * g64 * om) ** 1.5)


def hg_kept(g: ArrayLike, omc_cut: float) -> F64:
    """Share of a Henyey-Greenstein lobe scattering by more than the cut, P(1 - cos >
    omc_cut), from the inverse of the sampling map in common.cuh hg (Wang 1995 Eq. 3.22):
    xi = ((1 - g^2) / sqrt(1 + g^2 - 2 g cos) - (1 - g)) / 2g; isotropic 1 - omc_cut / 2."""
    g64 = np.asarray(g, np.float64)
    safe = np.where(np.abs(g64) < 1e-9, 0.5, g64)  # placeholder where the isotropic form is used
    d = (1 - safe) ** 2 + 2 * safe * omc_cut
    x = ((1 - safe**2) / np.sqrt(d) - (1 - safe)) / (2 * safe)
    return np.clip(np.where(np.abs(g64) < 1e-9, 1 - omc_cut / 2, x), 1e-12, 1.0)


def majorant(
    materials: Materials, kept_mus: F32, shift: DeviceShift | None, scatter_only: bool = False
) -> float:
    """Largest mu_t a sample can have. With a shift, a row that takes it reaches its
    absorption at the largest gain, plus the largest scattering among the drift-table
    rows its own translucency can reach, tr +- the drift size (ADR 0016 s.11; any
    pairing may occur), widened by a row each side for float rounding in the kernel's
    nearest-row pick; then a hair over, for float rounding. scatter_only
    (`Flag.PLACE_ROW_SCATTER_ONLY`): a sample may also pair any stone row's absorption
    (at the shift's largest gain) with the place row's scattering."""
    top = _majorant(materials, kept_mus, shift)
    if not scatter_only:
        return top
    a = materials.mua.astype(np.float64)
    if shift is not None and materials.along is not None:
        a = a + (shift.max_gain - 1.0) * materials.along[:, 1:]
    first, count = materials.tr_rows
    rows = np.zeros(len(a), bool)
    rows[2:] = True
    rows[first : first + count] = False  # table rows: only their mus is read
    rows[materials.white] = False
    pair = float((a[rows] + kept_mus[materials.white].astype(np.float64)).max(initial=0.0))
    return max(top, pair * (1.0 + 1e-5))


def _majorant(materials: Materials, kept_mus: F32, shift: DeviceShift | None) -> float:
    mut = materials.mua + kept_mus  # float32, as before ADR 0016: same majorant, same image
    if shift is None or materials.along is None:
        return float(mut.max())
    first, count = materials.tr_rows
    rows = np.ones(len(mut), bool)
    rows[first : first + count] = False  # table rows: only their mus is read
    takes = rows & (materials.along[:, 0] >= 0)
    if not takes.any():  # nothing varies: the majorant (and image) of the plain table
        return float(mut[rows].max())
    a = materials.mua + (shift.max_gain - 1.0) * materials.along[:, 1:]
    s = kept_mus.astype(np.float64)
    if count:
        tab = s[first : first + count].copy()
        d = min(max(shift.drift_size, 0.0), 1.0)
        for i in np.flatnonzero(takes):
            tr = float(materials.along[i, 0])
            lo = int(min(max(tr - d, 0.0), 1.0) * (count - 1) + 0.5) - 1
            hi = int(min(max(tr + d, 0.0), 1.0) * (count - 1) + 0.5) + 1
            s[i] = tab[max(lo, 0) : min(hi, count - 1) + 1].max(0)
    top = max(float(mut[rows & ~takes].max(initial=0.0)),
              float((a + s)[takes].max(initial=0.0)))  # fmt: skip
    return top * (1.0 + 1e-5)


LIGHT_KIND = {"directional": 0, "dome": 1, "disc": 2, "back": 3}


@dataclass(frozen=True)
class Light:
    """ADR 0007 7b: L1 = `Light("dome")`, L2 = `Light("disc")` (45 deg, radius 2.5 deg,
    `effective`), L3 = `Light("back")`. A disc has uniform radiance over a cone of
    half-angle `radius_deg`, scaled so the irradiance on a surface facing it is
    `irradiance`; radius -> 0 is the directional light. The back light is uniform radiance
    `radiance` over the hemisphere behind a finite slab, the camera side dark."""

    kind: Literal["directional", "dome", "disc", "back"]
    theta_deg: float = 45.0  # directional, disc: polar angle of the centre from the normal
    phi_deg: float = 90.0  # directional, disc: azimuth from plane.u toward plane.v
    irradiance: float = 1.0  # directional, disc: E on a surface facing the light
    radiance: float = 1.0  # dome, back: Ld
    radius_deg: float = 2.5  # disc: angular radius, effective (ADR 0007 7b)

    def __post_init__(self) -> None:
        if self.kind == "disc":
            if not 0.0 < self.radius_deg <= 90.0:
                raise ValueError("disc radius must lie in (0, 90] degrees")
            if self.theta_deg + self.radius_deg > 90.0 + 1e-9:
                raise ValueError("the disc must lie above the horizon")

    @property
    def one_minus_cos(self) -> float:
        """Disc: 1 - cos(radius), written to stay accurate for small radii."""
        return 2.0 * math.sin(math.radians(self.radius_deg) / 2.0) ** 2

    @property
    def disc_radiance(self) -> float:
        """Disc: Lr = E / (pi sin^2 radius)."""
        return self.irradiance / (math.pi * math.sin(math.radians(self.radius_deg)) ** 2)

    def white(self) -> float:
        """Radiance from a white Lambertian standard under this light. For a disc,
        the integral of cos over a cone is exactly cos(centre) times its value facing
        the cone, so this is E cos(theta) / pi as for the directional light. For the back
        light it is the bare light itself, so the factor is a transmittance factor."""
        if self.kind in ("dome", "back"):
            return self.radiance
        return self.irradiance * math.cos(math.radians(self.theta_deg)) / math.pi


@dataclass(frozen=True)
class View:
    """Pixel (i, j) covers [s0 + i p, s0 + (i + 1) p) x [t0 + j p, ...), row j up."""

    s0: float
    t0: float
    pixel_mm: float
    nx: int
    ny: int

    @classmethod
    def covering(cls, grid: GrowthGrid, pixel_mm: float) -> View:
        s0, t0 = float(grid.s[0]), float(grid.t[0])
        nx = int((float(grid.s[-1]) - s0) / pixel_mm)
        ny = int((float(grid.t[-1]) - t0) / pixel_mm)
        return cls(s0, t0, pixel_mm, nx, ny)

    def coarser(self, k: int) -> View:
        """Same origin, pixels k times larger (whole coarse pixels only)."""
        return View(self.s0, self.t0, self.pixel_mm * k, self.nx // k, self.ny // k)


@dataclass(frozen=True)
class Rendered:
    image: F64  # (ny, nx, 3) linear radiance, row 0 at t0 (bottom)
    seconds: float
    paths: int
    events: float  # tentative collisions per path
    real: float  # real collisions per path
    # with a void (the hollow as air): wall crossings per path, and the share of them whose
    # normal is a guess (the gate alone decided, voidbox.cuh wall_normal)
    crossings: float = 0.0
    guessed: float = 0.0
    passed: float = 0.0  # share of wall meetings that passed through (the rest reflected)
    # below the slab, leaving the void box's shell: the bottom rule's turns per path, and
    # the exits they belong to per path (a run of turns outside the shell is one exit)
    shell_turns: float = 0.0
    shell_exits: float = 0.0


CAM_DTYPE = np.dtype(
    [("s0", "<f4"), ("t0", "<f4"), ("pix", "<f4"), ("nx", "<i4"), ("ny", "<i4"),
     ("spp", "<i4"), ("seed", "<u4"), ("n_in", "<f4"), ("D", "<f4"), ("light", "<i4"),
     ("lth", "<f4"), ("lph", "<f4"), ("E", "<f4"), ("Ld", "<f4"), ("mubar", "<f4"),
     ("nmat", "<i4"), ("nprof", "<i4"), ("dt", "<f4"), ("order", "<i4"), ("flags", "<i4"),
     ("lomc", "<f4"), ("ba", "<f4", (3,)), ("wrow", "<i4")]
)  # fmt: skip


def render(
    scene: DeviceScene,
    view: View,
    materials: Materials,
    light: Light,
    *,
    spp: int,
    n_in: float = N_CHALCEDONY,
    depth_mm: float = math.inf,
    mubar: float | None = None,
    order: int = 0,
    flags: int = 0,
    seed: int = 1,
    block: int = 128,
    shift: DeviceShift | None = None,
    glare: bool = True,
    bottom_albedo: tuple[float, float, float] = (0.0, 0.0, 0.0),
    void: DeviceVoid | None = None,
) -> Rendered:
    """Linear radiance per pixel, including the face's specular F(0) L of a dome, or
    of a disc that contains the normal; glare=False leaves that reflection out, as a
    polariser or dark surround would (the owner's look, ADR 0019 B3).

    mubar: global majorant (default max mu_t, with any shift at its largest). order > 0
    keeps only that real-collision order (single scattering check). shift: materials that
    vary along the bands (shift.upload, for these materials); None renders each growth
    step's own material. bottom_albedo (with BLACK_BOTTOM, dome only): a nonzero value
    makes the black bottom matte, an index-matched Lambertian reflector of that albedo
    per channel (the look's grey bottom, ADR 0019; `effective`). void: where the stone is
    air (`voidgpu`; ADR 0019 s.6.12 step 4), rendered by the camera's void variant: the dome
    or the small lamp (disc, the sparkle view, step 5), without the face glare (the open
    mouth has no face); a stone's box also needs the black or matte bottom and no slipping
    fractures."""
    if void is not None:
        if light.kind not in ("dome", "disc") or glare:
            raise ValueError(
                "the hollow as air renders under the dome or the small lamp (disc), "
                "without the face glare"
            )
        if void.kind == 1 and not flags & Flag.BLACK_BOTTOM:
            raise ValueError("a void box needs the black or matte bottom")
        if void.kind == 1 and scene.fractures:
            raise ValueError("a void box takes no slipping fractures")
    if shift is not None and shift.materials is not materials:
        raise ValueError("the shift was uploaded for another material table")
    if "white" in scene.arrays and materials.white < 0:
        raise ValueError("a scene with white opal needs the material table's white row")
    scatter_only = bool(flags & Flag.PLACE_ROW_SCATTER_ONLY)
    if scatter_only and ("white" not in scene.arrays or materials.white < 0):
        raise ValueError("the scatter-only place row needs the scene's share and the row")
    if (
        shift is not None
        and shift.grid_shape is not None
        and (shift.grid_shape != tuple(scene.arrays["grid"].shape))
    ):
        raise ValueError("the baked drift was made on another growth-time grid")
    if light.kind == "back" and not math.isfinite(depth_mm):
        raise ValueError("the back light needs a finite slab (depth_mm)")
    if light.kind == "back" and flags & Flag.BLACK_BOTTOM:
        raise ValueError("the back light shines through the bottom: no black bottom")
    if any(a != 0.0 for a in bottom_albedo):
        if not flags & Flag.BLACK_BOTTOM or light.kind != "dome":
            raise ValueError("a matte bottom needs BLACK_BOTTOM and the dome")
        if not all(0.0 <= a <= 1.0 for a in bottom_albedo):
            raise ValueError(f"bottom albedo must be within 0..1, not {bottom_albedo}")
    if not flags & Flag.HOMOGENEOUS and depth_mm > scene.covers_mm + 1e-6:
        raise ValueError(f"a {depth_mm} mm slab is deeper than the growth grid covers "
                         f"({scene.covers_mm:.2f} mm): fill the grid deeper")  # fmt: skip
    cp = _gpu.cupy()
    kept_mus = materials.kept()[0].astype(np.float32)
    mua, mus = cp.asarray(materials.mua), cp.asarray(kept_mus)
    ph, prof = cp.asarray(materials.phase_table()), cp.asarray(materials.profile)
    mb = majorant(materials, kept_mus, shift, scatter_only) if mubar is None else mubar
    if mubar is None and scene.absorb_max > 0:  # the layers' absorption (ADR 0019)
        mb = (mb + scene.absorb_max) * (1.0 + 1e-5)
    paths = view.nx * view.ny * spp
    if paths >= 2**63:
        raise ValueError("too many paths")
    c = np.zeros((), CAM_DTYPE)
    vals = dict(s0=view.s0, t0=view.t0, pix=view.pixel_mm, nx=view.nx, ny=view.ny, spp=spp,
                seed=seed, n_in=n_in, D=depth_mm, light=LIGHT_KIND[light.kind],
                lth=math.radians(light.theta_deg), lph=math.radians(light.phi_deg),
                E=light.irradiance, Ld=light.radiance, mubar=mb, nmat=len(materials.g),
                nprof=len(materials.profile), dt=materials.dt, order=order,
                flags=int(flags), lomc=light.one_minus_cos, ba=bottom_albedo,
                wrow=materials.white)  # fmt: skip
    for key, v in vals.items():
        c[key] = v
    cam = cp.asarray(np.frombuffer(c.tobytes(), np.uint8))
    img = cp.zeros((view.ny, view.nx, 3), cp.float32)
    stats = cp.zeros(7, cp.uint64)
    k = _gpu.kernel("camera" if void is None else "camera_void", "render")
    _gpu.synchronize()
    t0 = time.perf_counter()
    from nodule.render.shift import off

    hs = (off() if shift is None else shift).struct
    head = (scene.struct, cam, hs) if void is None else (scene.struct, cam, hs, void.struct)
    k(((paths + block - 1) // block,), (block,), (*head, prof, mua, mus, ph, img, stats))
    _gpu.synchronize()
    sec = time.perf_counter() - t0
    out = img.get().astype(np.float64)
    f0 = ((n_in - 1) / (n_in + 1)) ** 2  # the face's specular reflectance seen by the camera
    if not glare:
        pass
    elif light.kind == "dome":
        out += f0 * light.radiance
    elif light.kind == "disc" and light.theta_deg <= light.radius_deg:  # the normal is in the disc
        out += f0 * light.disc_radiance
    st = stats.get()
    return Rendered(image=out, seconds=sec, paths=paths, events=float(st[0]) / paths,
                    real=float(st[1]) / paths, crossings=float(st[2]) / paths,
                    guessed=float(st[3]) / max(float(st[2]), 1.0),
                    passed=float(st[4]) / max(float(st[2]), 1.0),
                    shell_turns=float(st[5]) / paths, shell_exits=float(st[6]) / paths)  # fmt: skip


def reflectance_factor(image: F64, light: Light) -> F64:
    """Radiance relative to a white Lambertian standard under the same light (back light:
    relative to the bare light, i.e. a transmittance factor)."""
    return image / light.white()


def rolloff(x: F64, knee: float, white: float) -> F64:
    """A highlight shoulder for the eye (ADR 0019 s.6.6): x unchanged up to `knee`, then
    knee + d / (1 + a d), d = x - knee, with a set so `white` maps to 1 and slope 1 at the
    knee. Smooth and rising; above `white`, srgb clips as before. `effective`."""
    if not 0.0 < knee < 1.0 < white:
        raise ValueError(f"need 0 < knee < 1 < white, not knee {knee}, white {white}")
    a = 1.0 / (1.0 - knee) - 1.0 / (white - knee)
    d = np.maximum(x - knee, 0.0)
    return np.where(x <= knee, x, knee + d / (1.0 + a * d))


def srgb(x: F64, exposure: float = 1.0) -> NDArray[np.uint8]:
    """sRGB-encode linear values x * exposure (clipped to [0, 1]); rows flipped so
    +v is up in the stored image, and channels reversed from the renderer's
    450/550/650 nm order to R, G, B. Each channel is taken as the matching sRGB
    primary, an approximation (three wavelengths, no colour-matching functions).
    No tone curve (ADR 0007 section 2)."""
    y = np.clip(x * exposure, 0.0, 1.0)
    y = np.where(y <= 0.0031308, 12.92 * y, 1.055 * y ** (1 / 2.4) - 0.055)
    return (y[::-1, :, ::-1] * 255 + 0.5).astype(np.uint8)
