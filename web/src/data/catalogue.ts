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
 * - "frosted": carnelian, sard and plain chalcedony pebbles show their colour through a
 *   frosted, water-worn skin (owner, 2026-12-10).
 * - "rind": everything else (agates, thunder eggs, the other chalcedony stones): the
 *   illustrated rind. */
export type Skin = "rind" | "worn" | "frosted";
export function skinKind(summary: string): Skin {
  if (/^thunder-egg/.test(summary) || /\bbanded jasper\b/.test(summary)) return "rind";
  if (/\b(jasper|puddingstone)\b/.test(summary)) return "worn";
  if (/^pebble\b/.test(summary) && /\b(carnelian|chalcedony)\b/.test(summary)) return "frosted";
  return "rind";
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
