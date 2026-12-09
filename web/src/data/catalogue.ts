// The cabinet's stones (built locally into public/assets; see tools/build_assets.py).
import type { GalleryStone } from "./stones";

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
      return l;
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
}
export type RindStyle = "crust" | "partly worn" | "mostly worn";
export const NEUTRAL_RIND: RindLook = {
  pits: 0.45, scale: 1, patina: [0, 0, 0], patinaAmt: 0, window: 0, seed: [0, 0, 0],
  style: "crust", worn: 9, cap: 0, sparkle: 0, relief: 0.35, speck: [0, 0, 0, 0], crust: null,
};

/** Outside styles by share, from what a stone's recipe says of its rind, after 25 photos
 * of whole agates in the reference library (agatesim references, labelled "rough";
 * mostly Lake Superior beach stones, so lava nodules are under-represented) and the
 * private set's notes (lessons only). Seen there: thick granular rusty crusts; stones
 * worn through to their bands under a frosted sheen, with pocks; a crust cap on one
 * side; sparkly crystalline crusts; specked crusts. Effective, by eye; never evidence for
 * how a rind forms (ADR 0002). Thunder eggs keep a crust (their rhyolite ball), and so
 * does banded jasper (the owner gave it its rind back, 2026-12-10). */
const RIND_STYLES: Record<string, [number, number, number]> = {
  // shares of crust, partly worn, mostly worn
  shell: [0.8, 0.2, 0], // a thick mottled shell: weathers slowly
  rim: [0.45, 0.35, 0.2], // a thin rim (most volcanic stones)
  sediment: [0.6, 0.3, 0.1], // irregular sediment nodules, tan rind or none
  pebble: [0.1, 0.3, 0.6], // pebbles have been tumbled
  egg: [1, 0, 0], // thunder eggs and banded jasper
};
/** Crust colours where the recipe gives none (sRGB): rusty, grey, cream, green-black. */
const CRUSTS: [number, [number, number, number]][] = [
  [0.35, [140 / 255, 84 / 255, 50 / 255]],
  [0.3, [112 / 255, 104 / 255, 96 / 255]],
  [0.2, [176 / 255, 166 / 255, 146 / 255]],
  [0.15, [58 / 255, 62 / 255, 52 / 255]],
];
/** Speck colours (sRGB): green-grey, white, rust. */
const SPECKS: [number, number, number][] = [[0.45, 0.5, 0.4], [0.85, 0.83, 0.78], [0.55, 0.3, 0.15]];
/** An "echo" rind takes a muted colour from the stone's own colour class (nodule.rind
 * ECHO, lifted x1.08 as skinOf's tints are over nodule.rind's). */
const ECHO: Record<string, [number, number, number]> = Object.fromEntries(
  Object.entries({ neutral: [118, 116, 104], iron: [122, 74, 48], onyx: [66, 60, 54], stained: [112, 88, 58], carnelian: [134, 72, 44] })
    .map(([k, v]) => [k, v.map((x) => Math.min(1, (x * 1.08) / 255)) as [number, number, number]]),
);

/** Patinas, by share of rind stones (effective; a varnish of iron and manganese, a pale
 * crust, rust): about half the stones have none. */
const PATINAS: [number, [number, number, number], [number, number]][] = [
  [0.5, [0, 0, 0], [0, 0]],
  [0.25, [0.2, 0.15, 0.11], [0.45, 0.75]],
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
  const pits = pitsDraw < 0.4 ? 0.25 : pitsDraw < 0.75 ? 0.45 : 0.85; // light, as before, heavy
  const scale = 0.6 * Math.pow(1.6 / 0.6, u()); // 0.6..1.6, even in log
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
  const style: RindStyle = sd < shares[0] ? "crust" : sd < shares[0] + shares[1] ? "partly worn" : "mostly worn";
  const w = u(), c = u();
  const worn = style === "crust" ? 9 : style === "partly worn" ? 0.5 + 0.1 * w : 0.36 + 0.1 * w;
  const cap = style === "partly worn" && c < 0.5 ? 0.15 + 0.3 * u() : 0;
  const sparkle = style !== "mostly worn" && u() < 0.15 ? 0.6 + 0.6 * u() : 0;
  const relief = 0.2 + 0.4 * u();
  const speck: [number, number, number, number] = u() < 0.25 ? [...SPECKS[Math.floor(u() * SPECKS.length)]!, 0.5 + 0.5 * u()] : [0, 0, 0, 0];
  let crust: [number, number, number] | null = null;
  if (/\becho rind\b/.test(summary)) crust = ECHO[summary.split(", ")[2] ?? ""] ?? null;
  else if (where !== "egg" && !/\brind\b/.test(summary)) {
    let q = u(), j = 0;
    while (j < CRUSTS.length - 1 && q >= CRUSTS[j]![0]) q -= CRUSTS[j++]![0];
    crust = CRUSTS[j]![1];
  }
  const window = /\bwindow\b/.test(summary) ? 1 : 0;
  return { pits, scale, patina: colour, patinaAmt, window, seed, style, worn, cap, sparkle, relief, speck, crust };
}

/** The outer skin's tint from a recipe summary (prototype's skinOf): its rind colour
 * where it has one; thunder eggs show their host rock; otherwise a muted grey-brown. */
export function skinOf(summary: string): [number, number, number] {
  const rgb = (r: number, g: number, b: number): [number, number, number] => [r / 255, g / 255, b / 255];
  if (/^thunder-egg/.test(summary)) return rgb(150, 112, 98);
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
