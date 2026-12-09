"""Optical materials from agatesim's band fields (ADR 0007 section 3).

Two steps. `BandRecord` reads what fills each growth-time step from agatesim
`Fields` (phase, pigment, impurity, translucency), checking as it goes that these
depend on the step alone. In agatesim's 3D growth model they do: every band
property is drawn per band, and band = f(t_dep) (agatesim `growth_fields`). A
specimen that breaks this (an open cavity, hollow crystals, dendrites) is
refused rather than rendered wrong. `OpticsTable.materials` then turns each
distinct step into absorption, scattering and a phase function, the camera's
material table (camera.py: 0 host, 1 tube core, 2.. bands, band = profile[k]
for t in [k, k + 1) / STEPS).

THE MAPPING IS AN ASSUMPTION (ADR 0007 section 3): every coefficient below is
`effective` unless marked `physical`. Couplings between agatesim's fields and
optics are stated where they are made. Grades (ADR 0002): the Rayleigh
absorption arithmetic is *verified* against the reading notes; the pigment n, k
are `physical` within their sources; everything else is *speculative* until the
set-level comparison (ADR 0006 s.10). Renders are procedural and are never
evidence for what agate bands are made of.

Scattering follows ADR 0007 choice 7a C: two parts per band, kept as two
Henyey-Greenstein lobes (camera.Materials, lobes a and b). The grain part is
Apetz's virtual composite through the Mie series (mie.grain_part) [@apetz2003];
the pore part is water-filled spheres (mie.pore_part; ADR 0010). agatesim's translucency
(1 clear .. 0 milky) sets both: the grain radius runs log-linearly from Lorenzi's
blue-band to white-band grains [@lorenzi2022], and the pore fraction rises
toward milky as (1 - t)^4 (ADR 0012). Coupling translucency to both parts is an ASSUMPTION, and
every radius and fraction is `effective`, to be tuned by render-and-compare.
Nothing here claims which part makes agate's white bands white (ADR 0007 s.5).
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass, field
from typing import TYPE_CHECKING, Literal, NamedTuple

import numpy as np
from agatesim.fields import Phase, Pigment
from numpy.typing import ArrayLike, NDArray

from nodule.render.camera import N_CHALCEDONY, Materials
from nodule.render.mie import grain_part, pore_part
from nodule.render.record import FIELDS, STEPS, BandRecord
from nodule.render.whiteopal import WhiteKind, white_optics

if TYPE_CHECKING:
    from nodule.render.shift import ShiftArrays

__all__ = ["STEPS", "BandRecord", "Optics", "OpticsTable", "rayleigh_absorption"]

# The drift's table in translucency (ADR 0016 s.3): a drifted sample takes the nearest of
# these rows, so its translucency is off by at most 1/2048. A numerical choice, not a model
# one; each row costs ~1.4 ms of Mie series (measured), ~1.4 s in all.
TR_NODES = 1025

WAVELENGTH_NM = np.array([450.0, 550.0, 650.0])  # the renderer's channels (ADR 0007 s.2)

F64 = NDArray[np.float64]

# --- pigment optics -------------------------------------------------------------------------
# Complex index n + ik at 450/550/650 nm, `physical` within each source's spread.
# Hematite: the two sources disagree about 3x in the blue (notes/n2-reading/agate-optics2.md).
HEMATITE_NK = {
    # Go et al.'s retained set of five datasets, read from Fig. 3 (+-30% in k) [@go2022]
    "go2022": ((3.0, 3.1, 2.95), (1.0, 0.5, 0.2)),
    # ordinary ray, read from Fig. 3a (the 450 value is the 460 nm reading) [@bedidi1993]
    "bedidi1993": ((3.24, 3.255, 3.03), (0.31, 0.215, 0.185)),
}
# Goethite, Bedidi Fig. 3b [@bedidi1993]: n 2.42 (460)/2.28/2.21, k 0.068 (460)/0.085/0.08.
# Its k does not rise toward the blue, so it cannot give goethite's yellow; the 450 nm k
# below is raised past the absorption edge at 488 nm (479-493) [@scheinost1998]. That
# value is `effective` and *speculative* (ADR 0007 s.3).
GOETHITE_N = (2.42, 2.28, 2.21)
GOETHITE_K = (0.25, 0.085, 0.08)  # k(450) = 0.25 effective; 550, 650 physical
# With k(550) ~ k(650), green is absorbed only 1.21x red (hematite 2.7x), so a heavy loading
# renders olive (opaque jasper; ADR 0023 step 4). Opaque jasper alone takes a lower k(650)
# (OpticsTable.goethite_k650). 650 nm sits by goethite's 4T2 band (640-665 nm)
# [@sherman1985; @scheinost1998], so the reading need not be wrong, only unrepresentative of
# the whole red channel [inference].
# Pigments without a measured k: absorption SHAPE at 450/550/650 (relative to 550), all
# `effective`. Celadonite: relative K/S 1.5/1.0/1.8 from Bishop et al.'s powder spectrum
# (Fig. 6) via Kubelka-Munk [@bishop2008]. Manganese oxide: no k found, a neutral black.
# Violet: no source; the shape of agatesim's 2D palette end colour (agatesim ADR 0050),
# optical density of linear sRGB (100, 62, 130): 1.50/3.04/2.06 -> 0.49/1/0.68.
SHAPE = {
    Pigment.CELADONITE: (1.5, 1.0, 1.8),
    Pigment.MANGANESE: (1.0, 1.0, 1.0),
    Pigment.VIOLET: (0.49, 1.0, 0.68),
}
IRON_OXIDES = frozenset({Pigment.IRON, Pigment.HEMATITE, Pigment.GOETHITE})
MN_MUA = 30.0  # OpticsTable.mua550_mn's default (comment there); 3.0 before 2026-11-18
# Asymmetry of milky quartz's inclusions (OpticsTable.milk_mus): Mie for water in quartz
# (m 0.863), log-normal diameters with medians 2-50 um, gives 0.938-0.957, flat across the
# channels, Q_sca ~2 (neutral) (runs/hollow-air/milk_g.log). `physical` for that
# inclusion; liquid inclusions [@gilg2003, p. 1013], their sizes an assumption (ADR 0019
# s.6.12).
MILK_G = 0.94
# A milky lining's hollow (ADR 0019 s.6.12): the stand-in renders a void as its lining's
# material (cutface, A1), which would fill a slice's hole with the milk. With milk the
# profile holds two more entries: step STEPS repeats the last step (a time of exactly 1.0
# stays lining), and the last, STEPS + 1, is the last step's material without the milk,
# which the camera takes where the stand-in's void mask says hollow (`Scene.voidf`). A
# growth time cannot mark the void: interpolated, it would pass through every later
# step on the way (the 2026-11-20 review).


def rayleigh_absorption(n: Sequence[float], k: Sequence[float], phi: float,
                        n_med: float = N_CHALCEDONY) -> F64:  # fmt: skip
    """Absorption (per mm) at the three channels of a volume fraction `phi` of small
    spheres of index n + ik in a medium n_med: the electrostatic (dipole) limit of
    Mie theory, mu_a = phi (6 pi n_med / lambda) Im[(m^2 - 1)/(m^2 + 2)], m = (n + ik)/n_med.
    Valid for particles well below ~50 nm, where Bedidi's Mie albedo is <~ 0.3 so the
    scattering they add is neglected [@bedidi1993] [inference]."""
    m = (np.asarray(n) + 1j * np.asarray(k)) / n_med
    lam_mm = WAVELENGTH_NM * 1e-6
    return phi * 6 * math.pi * n_med / lam_mm * np.imag((m * m - 1) / (m * m + 2))


# --- the table ------------------------------------------------------------------------------


class Optics(NamedTuple):
    """One material per channel: absorption, total scattering, and the two lobes
    (asymmetry g of lobe a, share f of mus in lobe b, asymmetry gb of lobe b)."""

    mua: F64
    mus: F64
    g: F64
    f: F64
    gb: F64

    @classmethod
    def one_lobe(cls, mua: ArrayLike, mus: ArrayLike, g: float) -> Optics:
        return cls(np.asarray(mua, float) * np.ones(3), np.asarray(mus, float) * np.ones(3),
                   np.full(3, g), np.zeros(3), np.zeros(3))  # fmt: skip


@dataclass(frozen=True)
class OpticsTable:
    """Fields -> optics. Every number `effective` unless its comment says `physical`."""

    hematite: Literal["go2022", "bedidi1993"] = "go2022"  # owner's choice; see HEMATITE_NK
    # Host rock (material 0) and tube cores (material 1): the prototype's stand-ins, a dull
    # grey-brown rock and a dark green Fe-silicate core (agatesim reports tube cores as
    # celadonite-like).
    host: Optics = field(default=Optics.one_lobe([1.6, 1.0, 0.6], 15.0, 0.8))
    tube_core: Optics = field(default=Optics.one_lobe([2.5, 0.8, 1.8], 10.0, 0.8))
    # Clean chalcedony absorbs little: bounded by Lorenzi's total-transmittance loss of
    # ~0.13 per mm, which includes backscatter [@lorenzi2022]. ADR 0014 (closed): at the
    # bound, 0.13, the grey absorber the deep stone needs for contrast (4e); was 0.01.
    matrix_mua: float = 0.13
    # 7a C, grain part: crystallite radius (um) at translucency 1 (clear) and 0 (milky),
    # log-interpolated. The ends are Lorenzi's grain sizes, ~300 nm in blue bands and
    # ~5 um in white bands, halved to radii [@lorenzi2022].
    grain_r_clear_um: float = 0.15
    grain_r_milky_um: float = 2.5
    # 7a C, pore part: radius (um), index, and volume fraction pore_milky * (1 - t)^pore_gamma
    # (t: translucency). Tuning step 1 (ADR 0010 10a A): water-filled pores of ~0.1 um,
    # as Folk and Weaver saw them, at 1.75% with gamma 1, near the ~2% their densities give
    # if the pores hold water [@folk1952]; disputed (no such pores by TEM [@graetsch1985]).
    # 1.75% water scatters like the 0.3% air of the tested setting (ADR 0007's was 0.1% air).
    # Tuning step 2 (ADR 0012 12a A): gamma 4, so clear bands reach the grains' floor, with
    # pore_milky rescaled to keep the step-1 fraction (1.29%) at the n2-slice record's median
    # band, t 0.264. The curve's shape is an ASSUMPTION: no source measures pores band by
    # band. All `effective`, *speculative* as optics.
    pore_r_um: float = 0.1
    pore_n: float = 1.333  # water, `physical`
    pore_gamma: float = 4.0
    pore_milky: float = 0.0175 / 0.736**3  # = 0.04389
    quartz_mus: float = 0.05  # macrocrystalline quartz: nearly clear (one lobe)
    quartz_g: float = 0.9
    # Pigment loading: volume fraction at impurity 1 for the iron oxides (impurity scales it
    # linearly, an assumption), and mu_a at 550 nm at impurity 1 for the shape-only pigments.
    phi_iron_oxide: float = 4e-4  # ADR 0014 4f (ADR 0010 step 1 had 9e-4; earlier 3e-4)
    mua550_shape: float = 3.0
    # CELADONITE alone, where set (opaque green jasper, `nodule.stonetype`
    # JASPER_CELADONITE): its mu_a at 550 nm at impurity 1 and its absorption shape, in
    # place of mua550_shape and SHAPE. None keeps those (agate tints).
    celadonite_mua550: float | None = None
    celadonite_shape: tuple[float, float, float] | None = None
    # GOETHITE alone (not the IRON mixture), where set (opaque yellow jasper,
    # `nodule.stonetype` JASPER_GOETHITE_K650): k at 650 nm in place of GOETHITE_K's.
    # None keeps GOETHITE_K (every other stone).
    goethite_k650: float | None = None
    # MANGANESE (the dendrites' Mn oxide; plumes take their own strength) at impurity 1,
    # mm^-1, `effective`: Mn oxides are opaque, but at the shape pigments' 3.0 a dendrite
    # film ~0.1 mm thick passed about 3/4 of the light and rendered faint grey (owner:
    # "darker", 2026-11-18). 30 renders black (runs/dendrite-probe/mn/); for the owner's
    # eye (ADR 0018 s.17).
    mua550_mn: float = MN_MUA
    # Agatesim's unnamed IRON stain runs ochre to deep red as impurity rises (agatesim
    # render.STAIN): assumed a goethite-hematite mixture with hematite share = impurity.
    # BLUE and WHITE pigments are scattering, not pigment (agatesim ADR 0050), both in lobe
    # b: BLUE as Rayleigh scatterers (mu_s at 550 nm at impurity 1, lambda^-4, g 0), WHITE
    # as extra pores of the pore part's kind (volume fraction at impurity 1).
    mus_blue550: float = 2.0
    pore_white: float = 0.011667  # ADR 0010: 2e-3 scaled with pore_milky (0.0175 / 0.003)
    # Iron pigment floor (ADR 0014 4l, option A), `effective`: iron-oxide pigments (IRON,
    # HEMATITE, GOETHITE, and quartz's iron) add no absorption below this impurity; at
    # or above it they load as before (a step). An ASSUMPTION standing in for the unmeasured
    # share of a band's iron that forms pigment particles [@zhou2022; @zhang2025]. 0.28 is
    # the lowest floor that clears every band agatesim's stand-in shows neutral (C* < 8)
    # in the n2-slice record (4k); it is not fitted to the photos. 0 turns it off.
    iron_floor: float = 0.28
    # k at 650 nm for the HEMATITE pigment alone (None: the source's), `effective`,
    # *plausible* (ADR 0019 s.6, s.14). Measured hematite k at 650 nm disagrees about
    # sixfold (Go et al.'s retained sets 0.07-0.41; the source's 0.2 is their middle); the
    # variety pick, 0.05, sits at the low end, near Querry 1985. The earlier reason, a window
    # between hematite's bands, was tested and withdrawn (s.14): there is none. The IRON
    # pigment (the photo compare's) keeps the source's k.
    hematite_red_k: float | None = None
    # Colour centres of a tinted quartz centre (amethyst, smoky; work plan item 11):
    # absorption (mm^-1, the channels' order) added to quartz laid at or after step
    # quartz_tint_from, so early clear crystals (quartz in the crystal stage) stay clear.
    # `effective`, *plausible* (`nodule.varietyrender.QUARTZ_TINT_MUA` gives its sources).
    quartz_tint_mua: tuple[float, float, float] = (0.0, 0.0, 0.0)
    quartz_tint_from: int = 0
    # Milky quartz (a hollow's lining, ADR 0019 s.6.12): fluid inclusions' scattering (per
    # mm, the same in every channel) added to quartz laid at or after step milk_from, in a
    # lobe of its own. Strength `effective` (the owner's look, set per stone); MILK_G is
    # computed (runs/hollow-air/milk_g.py).
    milk_mus: float = 0.0
    milk_from: int = 0
    # White opal (ADR 0019 s.13, `nodule.render.whiteopal`): "plumes" renders the stone's
    # plumes as white opal, "rims" mantles its plumes or moss in a white opal rim; the
    # strength is the white row's transport mu_s (1 - g) at 550 nm, per mm. `effective`,
    # the owner's picks; the row is appended last (`Materials.white`).
    white: WhiteKind = "none"
    white_transport: float = 0.0
    # A banded jasper's fading bands (ADR 0023 "Built 2026-12-07"): fade_iron, the stone's
    # own iron (`nodule.varietyrender.optics_for` sets it where the recipe has a
    # `BandFade`), asks for the faded jasper's row (`fade_optics`), which the camera mixes
    # into a stone sample's scattering alone with the node's fade as probability
    # (`nodule.render.layerbake`); None: no fade. band_fade: the switch, False for the
    # before/after control (the bands then fade in colour only, as before). A stone takes
    # white opal or a fade, not both: they share the camera's place row.
    fade_iron: float | None = None
    band_fade: bool = True
    # fade_strength: the share of each node's fade the camera takes (0..1), `effective`.
    # At 1 the faded patches went fully flat, flatter than the previews; 0.85 leaves them
    # the preview's faint stripes (11 % of the stripe contrast outside the fade, measured
    # on the cabinet's t0-05; 0.7 left 20 %, 1 left 3 %): the owner's pick, 2026-12-07,
    # from renders beside previews (runs/fade-strength/, local). 0: as band_fade False.
    fade_strength: float = 0.85
    # A quartz-filled centre's crystals (owner, 2026-12-08, option D; ADR 0019 s.6.15). On
    # (True), the centre's milk leaves the step rows for the place row (`crystal_optics`),
    # taken per node with the grid's crystal share, and its tint varies per node
    # (`nodule.render.crystaltexture`). Not with white opal or a fade. None (unset) acts as
    # off in this table, but a variety stone's `optics_for` reads it as on (the owner's
    # default, 2026-12-08 evening) and sets True or False per stone; False on its `base`
    # is the off control.
    crystal_texture: bool | None = None

    def __post_init__(self) -> None:
        if (self.white == "none") != (self.white_transport == 0.0) or self.white_transport < 0:
            raise ValueError("white opal takes a positive strength, and no white none")
        if not 0.0 <= self.fade_strength <= 1.0:
            raise ValueError(f"a fade's strength must lie in 0..1, not {self.fade_strength}")
        if self.fade_iron is not None:
            if not 0.0 <= self.fade_iron <= 1.0:
                raise ValueError(f"a fade's iron must lie in 0..1, not {self.fade_iron}")
            if self.white != "none":
                raise ValueError(
                    "a stone takes white opal or a band fade, not both: they share the "
                    "camera's place row"
                )
        if self.crystal_texture and (self.white != "none" or self.fade_iron is not None):
            raise ValueError("a centre's crystal texture shares the place row: no white or fade")

    @property
    def fades(self) -> bool:
        """Whether the table builds the faded jasper's row (a fade, switched on)."""
        return self.band_fade and self.fade_iron is not None and self.fade_strength > 0

    def fade_optics(self, record: BandRecord) -> Optics | None:
        """The faded jasper's row: the scattering of red (HEMATITE) chalcedony at the
        stone's iron (`fade_iron`) and tr_fade, the mean translucency of the record's red
        chalcedony steps, each seen step counted once (unseen steps, before the first band
        or past the last, would weight the end bands). tr_fade is an ASSUMPTION,
        `effective`: the faded jasper scatters as its red bands do on average, as its
        colour is their iron evened out (`VarietyLayers.faded`). Absorption: the red's own
        at the stone's iron, kept for the record; the camera does not read it (a sample
        that takes the row keeps its own step's absorption). None without the fade, or
        with no red chalcedony step in the record."""
        if not self.fades:
            return None
        assert self.fade_iron is not None
        red = record.seen & (record.phase == Phase.CHALCEDONY)
        red &= record.pigment == Pigment.HEMATITE
        if not red.any():
            return None
        tr = float(np.mean(record.translucency[red].astype(np.float64)))
        return self.band(Phase.CHALCEDONY, Pigment.HEMATITE, self.fade_iron, tr)

    def crystal_optics(self) -> Optics | None:
        """A filled centre's milky crystal row (`crystal_texture`): quartz with the milk at
        CRYSTAL_MILK_PEAK times the stone's, taken for its scattering alone, with each
        node's share (`GrowthGrid.crystal`). None when off or without milk."""
        if not self.crystal_texture or self.milk_mus <= 0:
            return None
        from nodule.render.crystaltexture import CRYSTAL_MILK_PEAK

        o = Optics.one_lobe(self.matrix_mua, self.quartz_mus, self.quartz_g)
        milk = CRYSTAL_MILK_PEAK * self.milk_mus
        mus = np.asarray(o.mus, float) + milk
        return o._replace(mus=mus, f=milk / mus, gb=np.full(3, MILK_G))

    def _hematite(self, phi: float, red_k: float | None = None) -> F64:
        n, k = HEMATITE_NK[self.hematite]
        if red_k is not None:
            k = (k[0], k[1], red_k)
        return rayleigh_absorption(n, k, phi)

    def pigment_mua(self, pigment: int, impurity: float) -> F64:
        p, x = Pigment(pigment), float(impurity)
        if p in IRON_OXIDES and x < self.iron_floor:
            return np.zeros(3)
        phi = x * self.phi_iron_oxide
        if p is Pigment.HEMATITE:
            return self._hematite(phi, self.hematite_red_k)
        if p is Pigment.GOETHITE:
            k = GOETHITE_K if self.goethite_k650 is None else (*GOETHITE_K[:2], self.goethite_k650)
            return rayleigh_absorption(GOETHITE_N, k, phi)
        if p is Pigment.IRON:
            h = min(max(x, 0.0), 1.0)
            goethite = rayleigh_absorption(GOETHITE_N, GOETHITE_K, (1 - h) * phi)
            return self._hematite(h * phi) + goethite
        if p is Pigment.MANGANESE:
            return x * self.mua550_mn * np.asarray(SHAPE[p], float)
        if p is Pigment.CELADONITE:
            mua = self.mua550_shape if self.celadonite_mua550 is None else self.celadonite_mua550
            shape = SHAPE[p] if self.celadonite_shape is None else self.celadonite_shape
            return x * mua * np.asarray(shape, float)
        if p in SHAPE:
            return x * self.mua550_shape * np.asarray(SHAPE[p], float)
        return np.zeros(3)  # BLUE, WHITE: scattering only

    def grain_radius(self, translucency: float) -> float:
        a = min(max(float(translucency), 0.0), 1.0)
        lo, hi = math.log(self.grain_r_milky_um), math.log(self.grain_r_clear_um)
        return math.exp(a * hi + (1 - a) * lo)

    def scattering(self, pigment: int, impurity: float, translucency: float) -> Optics:
        """Scattering of a chalcedony deposit (mua left 0). Lobe a: the grains. Lobe b:
        the pores plus any BLUE scatterers, their g weighted by mu_s within the lobe (exact
        for the mean cosine; everything in lobe b is near-isotropic, g < ~0.65)."""
        a = min(max(float(translucency), 0.0), 1.0)
        mus_a, g_a = grain_part(self.grain_radius(a), WAVELENGTH_NM, N_CHALCEDONY)
        phi = (1 - a) ** self.pore_gamma * self.pore_milky
        if pigment == Pigment.WHITE:
            phi += max(float(impurity), 0.0) * self.pore_white
        mus_p, g_p = pore_part(self.pore_r_um, phi, self.pore_n, WAVELENGTH_NM, N_CHALCEDONY)
        mus_bl = np.zeros(3)
        if pigment == Pigment.BLUE:
            mus_bl = max(float(impurity), 0.0) * self.mus_blue550 * (550.0 / WAVELENGTH_NM) ** 4
        mus_b = mus_p + mus_bl
        gb = np.divide(mus_p * g_p, mus_b, out=np.zeros(3), where=mus_b > 0)
        mus = mus_a + mus_b
        return Optics(np.zeros(3), mus, g_a, mus_b / mus, gb)

    def band(self, phase: int, pigment: int, impurity: float, translucency: float) -> Optics:
        """Optics of one growth step's deposit."""
        if Phase(phase) is Phase.QUARTZ:
            # agatesim stains quartz by impurity as iron (render._quartz); same here.
            mua = self.matrix_mua + self.pigment_mua(Pigment.IRON, impurity)
            return Optics.one_lobe(mua, self.quartz_mus, self.quartz_g)
        if Phase(phase) is not Phase.CHALCEDONY:
            raise ValueError(f"no optics for phase {Phase(phase).name} in a band")
        mua = self.matrix_mua + self.pigment_mua(pigment, impurity)
        return self.scattering(pigment, impurity, translucency)._replace(mua=mua)

    def tinted(self, o: Optics, takes: bool) -> Optics:
        """A quartz deposit's optics with the tint's absorption, if it takes it."""
        if not takes:
            return o
        return o._replace(mua=np.asarray(o.mua, float) + np.asarray(self.quartz_tint_mua))

    def milky(self, o: Optics, takes: bool) -> Optics:
        """A quartz deposit's optics with the inclusions' scattering as lobe b, if it takes
        it (quartz's own scattering is one lobe, so lobe b is free)."""
        if not takes:
            return o
        mus = np.asarray(o.mus, float) + self.milk_mus
        return o._replace(mus=mus, f=self.milk_mus / mus, gb=np.full(3, MILK_G))

    def materials(self, record: BandRecord, shift: ShiftArrays | None = None) -> Materials:
        """The camera's material table for a record: 0 host, 1 tube core, then one
        material per distinct deposit, and the step -> material profile (dt = 1/STEPS).

        With a shift (ADR 0016), each deposit that takes it gets its translucency and its
        pigment's absorption at gain 1 (`Materials.along`): a lens multiplies the AMOUNT of
        the band's own pigment, mua = matrix_mua + gain x pigment_mua(pigment, impurity),
        at the band's impurity, so its hue stays and a band under the iron floor shows no
        lens (16b A, an ASSUMPTION). This departs from agatesim's own fields, which
        multiply impurity (`impurity x gain`); descriptors that read agatesim's colour see
        agatesim's version. With drift, TR_NODES rows of scattering follow, one per
        translucency in [0, 1] (the coupling of translucency to both scattering parts is
        ADR 0007's assumption). First scope: iron oxides only, whose scattering does not
        depend on pigment or impurity; any other pigment that takes the shift is refused.
        White opal's row, or a fade's (`fade_optics`), comes last as the place row
        (`Materials.white`); it takes no shift."""
        src = record.nearest_seen()
        cols = [getattr(record, name)[src].astype(np.float64) for name in FIELDS]
        # quartz that takes the tint, a key of its own so untinted quartz keeps its row
        tinted = (cols[0] == Phase.QUARTZ) & (np.arange(STEPS) >= self.quartz_tint_from)
        tinted &= any(v > 0 for v in self.quartz_tint_mua)
        # and quartz that takes the milk, independently (an amethyst lining takes both)
        milky = (cols[0] == Phase.QUARTZ) & (np.arange(STEPS) >= self.milk_from)
        milky &= self.milk_mus > 0 and not self.crystal_texture  # else the place row's
        keys = np.stack([*cols, tinted.astype(np.float64), milky.astype(np.float64)], 1)
        uniq, prof = np.unique(keys, axis=0, return_inverse=True)
        rows = [self.host, self.tube_core]
        for p, pg, x, tr, _, tq, mq in uniq:
            o = self.tinted(self.band(int(p), int(pg), float(x), float(tr)), bool(tq))
            rows.append(self.milky(o, bool(mq)))
        prof = prof.ravel()
        if self.milk_mus > 0 and not self.crystal_texture:  # the hollow's own (above MILK_G)
            k = keys[-1].copy()
            k[-1] = 0.0
            hit = np.flatnonzero((uniq == k).all(axis=1))
            if hit.size:
                void = int(hit[0])
            else:
                p, pg, x, tr, _, tq, _ = k
                rows.append(self.tinted(self.band(int(p), int(pg), float(x), float(tr)), bool(tq)))
                void = len(uniq)
            prof = np.r_[prof, prof[-1], void]
        along: F64 | None = None
        tr_rows = (0, 0)
        if shift is not None:
            along = np.zeros((len(rows), 4))
            along[:, 0] = -1.0
            for i, (p, pg, x, tr, takes, _, _) in enumerate(uniq):
                if not takes:
                    continue
                if Phase(int(p)) is not Phase.CHALCEDONY or Pigment(int(pg)) not in IRON_OXIDES:
                    raise ValueError(
                        f"materials varying along the bands are drawn for iron-stained "
                        f"chalcedony only, not {Phase(int(p)).name} {Pigment(int(pg)).name} "
                        "(ADR 0016 s.3)"
                    )
                along[2 + i] = [tr, *self.pigment_mua(int(pg), float(x))]
            if shift.drift is not None:
                tr_rows = (len(rows), TR_NODES)
                rows += [self.scattering(Pigment.IRON, 0.0, a)
                         for a in np.linspace(0.0, 1.0, TR_NODES)]  # fmt: skip
                along = np.r_[along, np.tile([-1.0, 0.0, 0.0, 0.0], (TR_NODES, 1))]
        white = -1
        if self.white != "none":  # the white opal row, last; it takes no shift
            white = len(rows)
            mus, g = white_optics(self.white_transport, WAVELENGTH_NM)
            rows.append(Optics(np.full(3, self.matrix_mua), mus, g, np.zeros(3), np.zeros(3)))
            if along is not None:
                along = np.r_[along, [[-1.0, 0.0, 0.0, 0.0]]]
        faded = self.fade_optics(record) or self.crystal_optics()
        if faded is not None:  # the faded jasper's row, last (no white then); no shift
            white = len(rows)
            rows.append(faded)
            if along is not None:
                along = np.r_[along, [[-1.0, 0.0, 0.0, 0.0]]]
        return Materials.of(
            mua=[r.mua for r in rows], mus=[r.mus for r in rows], g=[r.g for r in rows],
            profile=prof.ravel(), dt=1.0 / STEPS, f=[r.f for r in rows], gb=[r.gb for r in rows],
            along=along, tr_rows=tr_rows, white=white,
        )  # fmt: skip
