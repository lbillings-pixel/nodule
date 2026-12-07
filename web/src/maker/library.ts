// The phone library (owner, 2026-12-07; ADR 0024 s.10): on phones the workbench shows
// stones drawn ahead of time (web/tools/build_library.py, 1,000 a family) instead of
// running the stone maker, which takes 25-30 s to start and 1-6 min for most agates at
// phone speed. A library stone is the stone a desktop draws from the same number.
import { formatId, parseId, type Family, type MadeStone, type StoneAddress } from "../data/stones";
import { params } from "../ui/dom";

const base = (): string => `${import.meta.env.BASE_URL}assets/library/`;
const indexes = new Map<Family, Promise<string[]>>();

/** Phones (a coarse pointer that cannot hover) use the library; ?live and ?library force
 * either, for checks. */
export function usesLibrary(): boolean {
  const p = params();
  if (p.has("live")) return false;
  if (p.has("library")) return true;
  return matchMedia("(pointer: coarse) and (hover: none)").matches;
}

/** A family's library stone ids (an empty list when the library is missing). */
export function libraryIds(family: Family): Promise<string[]> {
  let p = indexes.get(family);
  if (!p) {
    p = fetch(`${base()}${family}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<string[]>) : []))
      .catch(() => []);
    indexes.set(family, p);
  }
  return p;
}

/** A random library stone's address of a family, or null without a library. */
export async function libraryAddress(family: Family, u: number): Promise<StoneAddress | null> {
  const ids = await libraryIds(family);
  return ids.length ? parseId(ids[Math.floor(u * ids.length)]!) : null;
}

export async function inLibrary(a: StoneAddress): Promise<boolean> {
  return (await libraryIds(a.family)).includes(formatId(a));
}

function base64(buf: ArrayBuffer): string {
  const b = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

/** A library stone as the stone maker would return it (its cut-out a WebP with the sheen). */
export async function libraryStone(a: StoneAddress): Promise<MadeStone> {
  const id = formatId(a);
  const dir = `${base()}${a.family}/`;
  const [meta, pic] = await Promise.all([
    fetch(`${dir}${id}.json`).then((r) => {
      if (!r.ok) throw new Error("This stone is not in the phone library.");
      return r.json() as Promise<Omit<MadeStone, "cutout" | "png">>;
    }),
    fetch(`${dir}${id}.webp`).then((r) => {
      if (!r.ok) throw new Error("This stone's picture is missing.");
      return r.arrayBuffer();
    }),
  ]);
  return { ...meta, png: "", cutout: base64(pic), library: true } as MadeStone;
}
