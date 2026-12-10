// The cabinet's stones (built locally into public/assets; see tools/build_assets.py).
import { us, type GalleryStone } from "./stones";

const base = import.meta.env.BASE_URL;
export const asset = (p: string): string => `${base}assets/${p}`;

let stones: Promise<GalleryStone[]> | null = null;
let volumes: Promise<Set<string>> | null = null;

/** True when the cabinet's index could not be read (the views say so, rather than
 * showing an empty cabinet); the next view asks again. */
export let cabinetFailed = false;

export function cabinet(): Promise<GalleryStone[]> {
  stones ??= fetch(asset("stones.json"))
    .then((r) => {
      if (!r.ok) throw new Error(`stones.json: ${r.status}`);
      return r.json() as Promise<GalleryStone[]>;
    })
    .then((l) => {
      cabinetFailed = false;
      // names and traits as shown, in US spelling (stones.ts us); summaries stay as built
      return l.map((s) => ({ ...s, name: us(s.name), traits: s.traits.map(us) }));
    })
    .catch((e: unknown) => {
      console.warn(e);
      cabinetFailed = true;
      stones = null;
      return [];
    });
  return stones;
}

export function withVolumes(): Promise<Set<string>> {
  volumes ??= fetch(asset("vol/index.json"))
    .then((r) => (r.ok ? (r.json() as Promise<string[]>) : []))
    .then((l) => new Set(l))
    .catch(() => new Set<string>());
  return volumes;
}

/** The outside of a stone in the 3D view.
 * - "worn": no husk. Jaspers and puddingstones (brecciated ones included) formed in beds
 *   or as conglomerates, not as nodules with a rind (the owner, 2026-12-10), so their
 *   own colours show outside, worn and unpolished. Banded jasper keeps a rind (owner).
 * - "frosted": carnelian, sard and plain chalcedony stones, pebbles or not, show their
 *   colour through a frosted, water-worn skin (owner, 2026-12-10). Keyed on the stone
 *   type's name, which always follows a shade ("deep red carnelian", "grey plain
 *   chalcedony"); an agate's bare "carnelian" palette is not one of these.
 * - "rind": everything else (agates, carnelian-coloured ones included, and thunder
 *   eggs): the illustrated rind. */
export type Skin = "rind" | "worn" | "frosted";
export function skinKind(summary: string): Skin {
  if (/^thunder-egg/.test(summary) || /\bbanded jasper\b/.test(summary)) return "rind";
  if (/\b(jasper|puddingstone)\b/.test(summary)) return "worn";
  if (/^[^,]+, solid, [^,]+ (carnelian|plain chalcedony),/.test(summary)) return "frosted";
  return "rind";
}

/** A rind's own look in the 3D view: how pitted, how coarse, any patina, any window.
 * All effective, by eye (owner, 2026-12-10: windows, more pitting, patina and texture
 * variety on a portion of the nodules). */
export interface RindLook {
  pits: number; // how dark the pits go (0.45 before 2026-12-10, for every stone)
  scale: number; // the texture's scale: above 1 finer, below coarser
  patina: [number, number, number]; // its colour (sRGB, 0..1)
  patinaAmt: number; // 0 none
  window: number; // 0 none; 1 where the recipe has a window
  seed: [number, number, number]; // where on the noise the stone's pattern sits
  style: RindStyle; // crust, partly worn or mostly worn (RIND_STYLES)
  worn: number; // where the rind is worn through: the stain noise above this (9: nowhere)
  cap: number; // how much more one side is worn than the other (a crust cap on the rest)
  sparkle: number; // a crystalline crust's glints, 0 none
  relief: number; // how rough the crust's surface (0.35 before 2026-12-10)
  speck: [number, number, number, number]; // specks of a second colour (sRGB) and their amount
  crust: [number, number, number] | null; // a crust colour where the recipe gives none
  texture: "granular" | "smooth" | "pitted" | null; // the crust's texture (TEXTURES); null: neutral
  grain: [number, number, number, number]; // the crust's grain: coarse, fine, pit rims, zones (GRAIN)
  extra: [number, number, number, number]; // worn depth limit (voxels), small windows' amount and threshold, unused
}
export type RindStyle = "crust" | "partly worn" | "mostly worn";
export const NEUTRAL_RIND: RindLook = {
  pits: 0.45, scale: 1, patina: [0, 0, 0], patinaAmt: 0, window: 0, seed: [0, 0, 0],
  style: "crust", worn: 9, cap: 0, sparkle: 0, relief: 0.35, speck: [0, 0, 0, 0], crust: null, texture: null,
  grain: [0.75, 0, 0, 0], extra: [21, 0, 0.74, 0],
};

/** Outside styles by share, from what a stone's recipe says of its rind. The references
 * (ADR 0024 s.15): 72 stones seen whole in 130 openly licensed Wikimedia Commons
 * photos, beside the reference library's earlier 25 "rough" photos (mostly Lake Superior
 * beach stones) and the private set's notes (lessons only). Nodules and geodes dug or in their rock keep a whole skin
 * (44 of 46 from lava, 10 of 10 from sediment, most simply broken open); stream and beach
 * stones are mostly worn (13 of 16). A recipe does not say where a stone was found. A rim
 * stone is worn a little more often than these counts suggest, by the owner's choice
 * (2026-12-10: 3 to 4 in 10 newly made stones worn; in the cabinet, A102-05, A102-04 and
 * A103-02 worn through, the last two pinned in CABINET_STYLES); pebbles keep their earlier shares (12 of the 16 loose stones come from two places, the
 * Black Hills and Lake Superior). Effective, by eye from thumbnails of what people chose
 * to photograph (not rates); never evidence for how a rind forms (ADR 0002). Thunder
 * eggs keep a crust (their rhyolite ball), and so does banded jasper (the owner gave it
 * its rind back, 2026-12-10). */
/** Two cabinet stones the owner chose to see worn through (2026-12-10), beside A102-05,
 * which the shares below wear as they are. */
const CABINET_STYLES: Record<string, RindStyle> = { "a102-04": "partly worn", "a103-02": "partly worn" };
const RIND_STYLES: Record<string, [number, number, number]> = {
  // shares of crust, partly worn, mostly worn
  shell: [0.85, 0.15, 0], // a thick mottled shell: weathers slowly
  rim: [0.65, 0.2, 0.15], // a thin rim (most volcanic stones): the owner's choice
  sediment: [0.8, 0.15, 0.05], // irregular sediment nodules, tan rind or none
  pebble: [0.1, 0.3, 0.6], // pebbles have been tumbled (unchanged)
  egg: [1, 0, 0], // thunder eggs and banded jasper
};
const rgb255 = (r: number, g: number, b: number): [number, number, number] => [r / 255, g / 255, b / 255];
/** Crust colours where the recipe gives none (sRGB), by the references' shares (of 72):
 * tan 20, brown 12, cream 10, grey 9, rust 9, dark 8, grey-green 3, white 1. */
const CRUSTS: [number, [number, number, number]][] = [
  [0.28, rgb255(165, 140, 105)], [0.17, rgb255(112, 86, 62)], [0.14, rgb255(186, 176, 154)], [0.125, rgb255(128, 124, 116)],
  [0.125, rgb255(140, 84, 50)], [0.11, rgb255(62, 60, 56)], [0.04, rgb255(100, 108, 92)], [0.01, rgb255(210, 206, 196)],
];
/** The owner's own photos' crust colours (lessons only; measured against a white
 * ground), weighed a bit higher than the references': olive, ochre yellow, dark
 * olive-grey, on one in seven stones that draw a crust colour.
 * Drawn from a stream of their own, so the stones that do not take one keep the colour
 * drawn from CRUSTS above. */
const OWN_CRUSTS: [number, [number, number, number]][] = [
  [0.5, rgb255(96, 86, 48)], [0.25, rgb255(150, 124, 56)], [0.25, rgb255(73, 67, 52)],
];
const OWN_SHARE = 0.14;
/** Crust textures by share, from the references: granular 32, smooth 7, pitted 5 of the 44
 * lava stones with a whole skin, moved towards pitted after the owner's own photos
 * (weighed a bit higher). Each sets the texture scale range (below 1 coarser),
 * relief range and how dark the pits go. Knobby (botryoidal) crusts, seen on sediment
 * geodes (6 of 10), are not drawn: this shader's noise makes soft blotches, not knobs
 * (tried 2026-12-10), and knobs would need new noise (compile cost). Thunder eggs and
 * banded jasper keep their earlier draws (no egg is among the references). */
type Texture = "granular" | "smooth" | "pitted";
const TEXTURES: [number, Texture][] = [[0.62, "granular"], [0.13, "smooth"], [0.25, "pitted"]];
const TEXTURE_LOOK: Record<Texture, { scale: [number, number]; relief: [number, number]; pits: [number, number] }> = {
  granular: { scale: [1.1, 2.0], relief: [0.3, 0.5], pits: [0.25, 0.45] },
  smooth: { scale: [0.8, 1.1], relief: [0.15, 0.25], pits: [0.2, 0.3] },
  pitted: { scale: [0.8, 1.3], relief: [0.3, 0.45], pits: [0.6, 0.75] },
};
/** The crust's grain (shader rindGrain), after the owner's own photos (lessons only): a
 * strong light and dark grain at two scales, about four times the earlier crust's
 * local contrast; pale rims round the pits on some stones; zones, one part of a stone
 * rougher than another, on half. Ranges by texture; never every feature on every stone.
 * Effective, by eye and by local contrast against the photos. */
const GRAIN: Record<Texture, { coarse: [number, number]; fine: [number, number] }> = {
  granular: { coarse: [0.9, 1.4], fine: [1.0, 1.8] },
  smooth: { coarse: [0.8, 1.0], fine: [0.3, 0.6] },
  pitted: { coarse: [0.9, 1.3], fine: [0.8, 1.4] },
};
/** A stream of draws from a stone's number and a key of its own, so no other draw
 * shifts it. */
const stream = (key: string): (() => number) => {
  let h = 2166136261;
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
};
const pickShare = <T,>(table: [number, T][], q: number): T => {
  let j = 0;
  while (j < table.length - 1 && q >= table[j]![0]) q -= table[j++]![0];
  return table[j]![1];
};
/** Speck colours (sRGB): green-grey, white, rust. */
const SPECKS: [number, number, number][] = [[0.45, 0.5, 0.4], [0.85, 0.83, 0.78], [0.55, 0.3, 0.15]];
/** An "echo" rind takes a muted colour from the stone's own colour class (nodule.rind
 * ECHO, lifted x1.08 as skinOf's tints are over nodule.rind's). */
const ECHO: Record<string, [number, number, number]> = Object.fromEntries(
  Object.entries({ neutral: [118, 116, 104], iron: [122, 74, 48], onyx: [66, 60, 54], stained: [112, 88, 58], carnelian: [134, 72, 44] })
    .map(([k, v]) => [k, v.map((x) => Math.min(1, (x * 1.08) / 255)) as [number, number, number]]),
);

/** Patinas, by share of rind stones (effective; a varnish of iron and manganese, a
 * blue-black stain (after the owner's own photos), a pale crust, rust): about half the
 * stones have none. */
const PATINAS: [number, [number, number, number], [number, number]][] = [
  [0.5, [0, 0, 0], [0, 0]],
  [0.13, [0.2, 0.15, 0.11], [0.45, 0.75]],
  [0.12, [0.2, 0.22, 0.25], [0.45, 0.75]],
  [0.15, [0.78, 0.75, 0.68], [0.3, 0.55]],
  [0.1, [0.55, 0.3, 0.16], [0.35, 0.6]],
];

/** A stone's rind look, fixed by its number (so a stone always looks the same) and its
 * recipe: a window only where the recipe has one, so the 3D view agrees with the
 * render. Stones that show their own outside (skinKind) keep the neutral look. */
export function rindLook(id: string, summary: string): RindLook {
  if (skinKind(summary) !== "rind") return NEUTRAL_RIND;
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  const u = (): number => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const pitsDraw = u();
  const scaleDraw = u();
  let pick = u(), k = 0;
  while (k < PATINAS.length - 1 && pick >= PATINAS[k]![0]) pick -= PATINAS[k++]![0];
  const [, colour, [lo, hi]] = PATINAS[k]!;
  const patinaAmt = hi > 0 ? lo + (hi - lo) * u() : 0;
  const seed: [number, number, number] = [u() * 50, u() * 50, u() * 50];
  // drawn after the earlier draws, so pits, scale, patina and seed stay as they were
  const where = /^thunder-egg/.test(summary) || /\bbanded jasper\b/.test(summary) ? "egg" : /^pebble/.test(summary) ? "pebble"
    : /\brind shell\b/.test(summary) ? "shell" : /^irregular/.test(summary) ? "sediment" : "rim";
  const shares = RIND_STYLES[where]!;
  const sd = u();
  const style: RindStyle = CABINET_STYLES[id] ?? (sd < shares[0] ? "crust" : sd < shares[0] + shares[1] ? "partly worn" : "mostly worn");
  const w = u(), c = u();
  const worn = style === "crust" ? 9 : style === "partly worn" ? 0.5 + 0.1 * w : 0.36 + 0.1 * w;
  const cap = style === "partly worn" && c < 0.5 ? 0.15 + 0.3 * u() : 0;
  const sparkle = style !== "mostly worn" && u() < 0.15 ? 0.6 + 0.6 * u() : 0;
  const reliefDraw = u();
  const speck: [number, number, number, number] = u() < 0.25 ? [...SPECKS[Math.floor(u() * SPECKS.length)]!, 0.5 + 0.5 * u()] : [0, 0, 0, 0];
  let crust: [number, number, number] | null = null;
  if (/\becho rind\b/.test(summary)) crust = ECHO[summary.split(", ")[2] ?? ""] ?? null;
  else if (where !== "egg" && !/\brind\b/.test(summary)) {
    crust = pickShare(CRUSTS, u());
    const own = stream(`${id}#crust`);
    if (own() < OWN_SHARE) crust = pickShare(OWN_CRUSTS, own());
  }
  // the crust's texture sets scale, relief and pits within its ranges (from the draws
  // above); eggs keep the earlier formulas
  // the texture's own draw, from the number alone: no other draw shifts it
  const textureDraw = stream(`${id}#texture`)();
  const texture = where === "egg" ? null : pickShare(TEXTURES, textureDraw);
  let scale = 0.6 * Math.pow(1.6 / 0.6, scaleDraw); // 0.6..1.6, even in log
  let relief = 0.2 + 0.4 * reliefDraw;
  let pits = pitsDraw < 0.4 ? 0.25 : pitsDraw < 0.75 ? 0.45 : 0.85; // light, as before, heavy
  if (texture) {
    const t = TEXTURE_LOOK[texture];
    scale = t.scale[0] * Math.pow(t.scale[1] / t.scale[0], scaleDraw); // even in log
    relief = t.relief[0] + (t.relief[1] - t.relief[0]) * reliefDraw;
    pits = t.pits[0] + (t.pits[1] - t.pits[0]) * pitsDraw;
  }
  const window = /\bwindow\b/.test(summary) ? 1 : 0;
  // the grain, from its own stream; eggs keep the earlier, neutral crust
  let grain: [number, number, number, number] = [0.75, 0, 0, 0];
  if (texture) {
    const g = stream(`${id}#grain`), r = GRAIN[texture];
    const coarse = r.coarse[0] + (r.coarse[1] - r.coarse[0]) * g(), fine = r.fine[0] + (r.fine[1] - r.fine[0]) * g();
    const rims = texture !== "smooth" && g() < 0.35 ? 0.4 + 0.4 * g() : 0;
    const zones = g() < 0.5 ? 0.35 + 0.4 * g() : 0;
    grain = [coarse, fine, rims, zones];
  }
  // a thin stone with a centre, partly worn, is worn only through its outer bands and in
  // smaller patches (the owner: a centre seldom shows on an unpolished stone); small
  // windows (chips) on 1 in 5, from their own stream (eggs none)
  const thin = /^prolate/.test(summary) && /quartz-(filled|lined)|hollow/.test(summary) && style === "partly worn";
  const depth = thin ? 10 : 21;
  const ch = stream(`${id}#chips`);
  const chips = where !== "egg" && ch() < 0.2 && !/\bwindow\b/.test(summary) ? 1 : 0; // not beside a recipe window
  const extra: [number, number, number, number] = [depth, chips, 0.66 + 0.04 * ch(), 0];
  return { pits, scale, patina: colour, patinaAmt, window, seed, style, worn: thin ? worn + 0.12 : worn, cap: thin ? cap / 2 : cap, sparkle, relief, speck, crust, texture, grain, extra };
}

/** A thunder egg's shell colours (sRGB; nodule.eggball.SHELLS, the same values). */
const EGG_SHELLS: Record<string, [number, number, number]> = Object.fromEntries(
  Object.entries({
    brown: [118, 92, 70], "red-brown": [128, 76, 60], "pink-brown": [150, 112, 98], tan: [166, 140, 110],
    "grey-brown": [126, 118, 108], cream: [194, 180, 156], "green-brown": [112, 106, 82],
  }).map(([k, v]) => [k, v.map((x) => x / 255) as [number, number, number]]),
);

/** A thunder egg drawn before its rock ball (ADR 0027): its summary names no shell. */
export const beforeBall = (summary: string): boolean => /^thunder-egg/.test(summary) && !/\bshell [a-z-]+/.test(summary);

/** The outer skin's tint from a recipe summary (prototype's skinOf): its rind colour
 * where it has one; thunder eggs show their host rock; otherwise a muted grey-brown. */
export function skinOf(summary: string): [number, number, number] {
  const rgb = (r: number, g: number, b: number): [number, number, number] => [r / 255, g / 255, b / 255];
  if (/^thunder-egg/.test(summary)) {
    // the egg's own outside (ADR 0027; nodule.eggball): its pale skin where it has one,
    // else its shell colour; an egg drawn before its ball keeps the host's tint
    if (/, skin \d/.test(summary)) return rgb(182, 166, 142);
    const shell = /\bshell ([a-z-]+)/.exec(summary)?.[1];
    return (shell && EGG_SHELLS[shell]) || rgb(150, 112, 98);
  }
  const tints: [string, [number, number, number]][] = [
    ["yellow-ochre", rgb(150, 118, 70)],
    ["red-brown", rgb(122, 74, 54)],
    ["brown-green", rgb(104, 98, 70)],
    ["green", rgb(92, 104, 82)],
    ["tan", rgb(150, 128, 100)],
    ["brown", rgb(112, 86, 62)],
  ];
  for (const [w, c] of tints) if (summary.includes(`${w} rind`)) return c;
  if (/^pebble/.test(summary)) return rgb(148, 128, 104);
  return rgb(112, 104, 96);
}
