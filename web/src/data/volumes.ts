// Drawn stones' 3D volumes (ADR 0026 s.2): built in the stone maker, held for the visit,
// and stored with the stone when it is kept (gzipped, a few MB each).
import type { Volume } from "../gl/stone3d";
import type { BuiltVolume } from "../maker/client";
import { drawer, type StoredVolume } from "./drawer";

/** Volumes built this visit (kept stones' too, so a page need not unpack them again). */
const built = new Map<string, BuiltVolume>();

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
  built.set(v.meta.id, v);
}

/** Store a held volume with its kept stone. Throws on a full device (QuotaExceededError). */
export async function store(id: string, generator: string): Promise<boolean> {
  const v = built.get(id);
  if (!v) return false;
  const [rgba, t] = await Promise.all([gzip(v.rgba), gzip(v.t)]);
  const rec: StoredVolume = { id, format: 1, generator, meta: v.meta, rgba, t };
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
  return asVolume({ meta: s.meta, rgba, t });
}

/** Whether a plain-words error is the device being full. */
export function isQuota(e: unknown): boolean {
  return e instanceof DOMException && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED");
}
