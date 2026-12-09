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
}
export const NEUTRAL_RIND: RindLook = { pits: 0.45, scale: 1, patina: [0, 0, 0], patinaAmt: 0, window: 0, seed: [0, 0, 0] };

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
  return { pits, scale, patina: colour, patinaAmt, window: /\bwindow\b/.test(summary) ? 1 : 0, seed };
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
