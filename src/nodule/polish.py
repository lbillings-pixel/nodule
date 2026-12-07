"""A polished face's sheen (owner, 2026-12-07; ADR 0025): a flat polished face mirrors
the studio's softbox, so a soft bright patch lies over part of it, while rough parts
(breccia cement, puddingstone sand) spread the same light thinly and stay matte.

The renders drop the face's glare (ADR 0019 s.6, `nodule.render.camera`): a dome mirrored
in the whole face veils it, which washed the stones out. The sheen is the reflection of
one softbox instead, so most of the face keeps its depth of colour. The owner chose it
from a look sheet (runs/polish-look/look-polish.png, column B "soft sheen") over a
window glint, which hides surface detail in still pictures; a glint belongs only where
the face moves (the app's 3D view).

Added on top of a finished picture, in linear light, as a renderer adds a face's
specular part: the stone's own pixels are unchanged underneath, and `polish_mask` says
where it lies. The softbox is drawn in the picture's own frame (fractions of its width
and height), so the patch sits at the same place on any picture. All parameters are
`effective` (the owner's pick by eye). Appearance only (ADR 0002).
"""

from __future__ import annotations

import numpy as np
from agatesim._scipy import gaussian
from agatesim.fields import Phase
from numpy.typing import NDArray

from nodule.specimen import Specimen, SpecimenCut

F64 = NDArray[np.float64]
U8 = NDArray[np.uint8]
Mask = NDArray[np.bool_]

# The softbox's patch on the face: centre (fractions of the picture's width and height,
# from the top left), half sides (fractions of its longer side), turned by ANGLE (rad);
# its edge fades over FEATHER, and its middle is brightest (the patch's own shape to the
# power LOBE). PEAK: the light the face mirrors at the patch's middle, linear (a white
# Lambertian face 1; the Fresnel ~0.045 of chalcedony folded in). `effective`.
CENTRE = (0.22, 0.20)
HALF = (0.30, 0.20)
ANGLE = -0.5
FEATHER = 0.30
LOBE = 1.5
PEAK = 0.20
# A rough face mirrors no patch: it spreads the light it gets thinly, a faint even lift
# and a broad glow under the softbox (ROUGH_BLUR of the longer side). `effective`.
ROUGH_LIFT = 0.012
ROUGH_GLOW = 0.25
ROUGH_BLUR = 0.08
COARSE = 8  # the rough glow's grid, in pixels
EDGE_BLUR_PX = 0.7  # the masks' edges softened, as the picture's own edges are


def polish_mask(cut: SpecimenCut, cement: Mask | None = None) -> tuple[Mask, Mask]:
    """(polished, matte) over a cut, in the cut's row order (rows up the plane; flip for
    a picture). Polished: the stone's chalcedony and quartz (agate, jasper, chalcedony,
    flint pieces) and what they hold (moss, dendrites, tubes: polished with them);
    matte: `cement` (a fragment stone's cement or sand, inside the stone).
    The host, its rind and hollows take neither."""
    ph = cut.fields.phase
    stone = cut.inside & np.isin(ph, (Phase.CHALCEDONY, Phase.QUARTZ, Phase.INCLUSION))
    matte = np.zeros_like(cut.inside) if cement is None else cut.inside & cement
    return stone & ~matte, matte


def stone_masks(specimen: Specimen, cut: SpecimenCut) -> tuple[Mask, Mask]:
    """`polish_mask` of a built stone's cut, its cement or sand read from the stone's
    fragment layer (impurity alone cannot find a dark or sandy cement)."""
    from nodule.variety.layers import VarietyLayers

    cement = None
    layers = specimen.layers
    if isinstance(layers, VarietyLayers) and layers.fragments is not None:
        ss, tt = np.meshgrid(cut.s, cut.t)
        _, piece = layers.fragments.pieces(cut.plane.points(ss, tt).reshape(-1, 3))
        cement = ~piece.reshape(cut.inside.shape)
    return polish_mask(cut, cement)


def softbox(h: int, w: int) -> F64:
    """The softbox's patch (0..1) over an h x w picture, rows top to bottom."""
    return softbox_at(h, w, h, w, 1)


def softbox_at(rows: int, cols: int, h: int, w: int, step: int) -> F64:
    """The patch of an h x w picture at its pixels (i, j) x step, rows x cols of them."""
    y, x = (np.mgrid[0:rows, 0:cols] * step).astype(np.float64)
    s = float(max(h, w))
    u, v = (x - CENTRE[0] * w) / s, (y - CENTRE[1] * h) / s
    ca, sa = np.cos(ANGLE), np.sin(ANGLE)
    u, v = ca * u + sa * v, -sa * u + ca * v
    du, dv = np.abs(u) - HALF[0], np.abs(v) - HALF[1]
    out = np.hypot(np.maximum(du, 0), np.maximum(dv, 0)) + np.minimum(np.maximum(du, dv), 0)
    return np.clip(0.5 - out / FEATHER, 0.0, 1.0) ** LOBE


def to_linear(rgb: U8) -> F64:
    a = rgb.astype(np.float64) / 255.0
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def to_srgb(lin: F64) -> U8:
    a = np.clip(lin, 0.0, 1.0)
    s = np.where(a <= 0.0031308, 12.92 * a, 1.055 * a ** (1 / 2.4) - 0.055)
    return np.round(255 * s).astype(np.uint8)


def sheen_light(polished: Mask, matte: Mask) -> F64:
    """The light (h, w), linear, that the sheen adds to each pixel of a picture whose
    polished and matte parts are given (rows top to bottom)."""
    if polished.shape != matte.shape:
        raise ValueError("the masks must share the picture's shape")
    h, w = polished.shape
    box = PEAK * softbox(h, w)
    pol = gaussian(polished.astype(np.float64), EDGE_BLUR_PX)
    out = pol * box
    if matte.any():
        mat = gaussian(matte.astype(np.float64), EDGE_BLUR_PX)
        out += mat * (ROUGH_LIFT + ROUGH_GLOW * rough_glow(h, w))
    return out


def rough_glow(h: int, w: int) -> F64:
    """The softbox's patch (at PEAK) blurred by ROUGH_BLUR of the longer side: worked on
    a grid COARSE times smaller and spread back bilinearly (the glow is smooth; a full-size
    blur this wide costs about a second in a phone's browser)."""
    hc, wc = -(-h // COARSE) + 1, -(-w // COARSE) + 1
    small = gaussian(PEAK * softbox_at(hc, wc, h, w, COARSE), max(h, w) * ROUGH_BLUR / COARSE)
    rows = np.arange(h, dtype=np.float64) / COARSE
    cols = np.arange(w, dtype=np.float64) / COARSE
    r0 = np.minimum(rows.astype(int), hc - 2)
    c0 = np.minimum(cols.astype(int), wc - 2)
    fr, fc = (rows - r0)[:, None], (cols - c0)[None, :]
    a, b = small[r0][:, c0], small[r0][:, c0 + 1]
    c, d = small[r0 + 1][:, c0], small[r0 + 1][:, c0 + 1]
    return (a * (1 - fc) + b * fc) * (1 - fr) + (c * (1 - fc) + d * fc) * fr


def add_sheen(rgb: U8, polished: Mask, matte: Mask) -> U8:
    """A picture (h, w, 3) sRGB with the sheen on its polished parts."""
    if rgb.shape[:2] != polished.shape:
        raise ValueError("the masks must match the picture")
    return to_srgb(to_linear(rgb) + sheen_light(polished, matte)[..., None])


def mask_png(polished: Mask, matte: Mask) -> U8:
    """Both masks in one grey picture: 255 polished, 128 matte, 0 neither."""
    return np.where(polished, 255, np.where(matte, 128, 0)).astype(np.uint8)


def masks_of(png: U8) -> tuple[Mask, Mask]:
    """`mask_png`'s two masks back."""
    return png >= 192, (png >= 64) & (png < 192)
