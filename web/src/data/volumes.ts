// Drawn stones' 3D volumes (ADR 0026 s.2): built in the stone maker, held for the visit,
// and stored with the stone when it is kept (gzipped, a few MB each).
import type { Volume } from "../gl/stone3d";
import type { BuiltVolume } from "../maker/client";
import { drawer, type StoredVolume } from "./drawer";

/** Volumes held this visit: built here, or unpacked from the device (so a stone taken out
 * of the drawer and kept again keeps its 3D view). The last few only: each is 10-35 MB. */
const built = new Map<string, Pick<BuiltVolume, "meta" | "rgba" | "t">>();
const HELD = 3;

function holdOne(v: Pick<BuiltVolume, "meta" | "rgba" | "t">): void {
  built.delete(v.meta.id);
  built.set(v.meta.id, v);
  for (const k of built.keys()) if (built.size > HELD) built.delete(k);
}

async function gzip(b: Uint8Array): Promise<Blob> {
  return new Response(new Blob([b as BlobPart]).stream().pipeThrough(new CompressionStream("gzip"))).blob();
}

async function gunzip(b: Blob): Promise<Uint8Array> {
  return new Uint8Array(await new Response(b.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
}

export function asVolume(v: Pick<BuiltVolume, "meta" | "rgba" | "t">): Volume {
  const { dims, voxel_mm, cut_index, summary } = v.meta;
  return { meta: { dims, voxel_mm, cut_index, summary }, rgba: v.rgba, t: v.t, faces: null };
}

/** A built volume, for this visit. */
export function hold(v: BuiltVolume): void {
  holdOne(v);
}

/** Store a stone's volume (the one its page shows) with the kept stone. Throws on a full
 * device (QuotaExceededError). */
export async function store(id: string, v: Volume, generator: string): Promise<boolean> {
  const [rgba, t] = await Promise.all([gzip(v.rgba), gzip(v.t)]);
  const rec: StoredVolume = { id, format: 1, generator, meta: { id, ...v.meta }, rgba, t };
  await drawer.keepVolume(rec);
  return true;
}

/** A stone's volume: this visit's, else the stored one, else null. */
export async function find(id: string): Promise<Volume | null> {
  const v = built.get(id);
  if (v) return asVolume(v);
  const s = await drawer.getVolume(id).catch(() => undefined);
  if (!s || s.format !== 1) return null;
  const [rgba, t] = await Promise.all([gunzip(s.rgba), gunzip(s.t)]);
  holdOne({ meta: s.meta, rgba, t });
  return asVolume({ meta: s.meta, rgba, t });
}

/** Whether a plain-words error is the device being full. */
export function isQuota(e: unknown): boolean {
  return e instanceof DOMException && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED");
}
