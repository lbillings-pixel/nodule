// Messages between the app and the stone-making worker.
import type { MadeStone, StoneAddress } from "../data/stones";

export type BootStage = "runtime" | "packages" | "source" | "ready";

export interface Download {
  name: string;
  transfer: number; // bytes over the network (0 when cached or not reported)
  encoded: number; // bytes of the (compressed) body
  decoded: number; // bytes after decompression
}

/** The generator zip, and its compiled twin if the build made one (build_assets.py
 * --pyc): used only when the worker's Python has the same bytecode magic. */
export interface Generator {
  source: string;
  compiled?: { url: string; magic: string };
}

/** A drawn stone's 3D volume as the worker sends it (ADR 0026 s.2): raw voxels, y up, z
 * along the recipe cut's normal; the same layout as the cabinet's volumes. */
export interface VolumeMetaOut {
  id: string;
  dims: [number, number, number];
  voxel_mm: number;
  cut_index: number;
  summary: string;
}

export type ToWorker =
  | { type: "boot"; generator: Generator }
  | { type: "make"; job: number; address: StoneAddress }
  /** a 3D volume, step 1: grow the stone, cut a few slices, send a forecast */
  | { type: "volume"; job: number; address: StoneAddress; recipe?: string }
  /** step 2: cut the rest (sent after the forecast, if the visitor goes on) */
  | { type: "volume-go"; job: number };

export type FromWorker =
  | {
      type: "stage";
      stage: BootStage;
      seconds: number;
      downloads?: Download[];
      python?: string;
      /** the last stage's parts, in seconds, and whether the compiled generator was used */
      parts?: { fetch: number; unpack: number; imports: number; compiled: boolean };
    }
  | { type: "progress"; job: number; fraction: number | null; label: string; eta: number | null }
  /** wasmBytes: the size of Pyodide's WebAssembly memory after the stone (it never
   * shrinks, so this is the worker's peak so far) */
  | { type: "done"; job: number; stone: MadeStone; seconds: number; wasmBytes?: number }
  /** a volume's step 1 is done: how long the rest will take, from the slices cut so far */
  | { type: "forecast"; job: number; slices: number; perSliceS: number; forecastS: number; seconds: number }
  | { type: "volume-done"; job: number; meta: VolumeMetaOut; rgba: ArrayBuffer; t: ArrayBuffer; seconds: number; wasmBytes?: number }
  | { type: "error"; job: number | null; message: string }
  /** the worker is still starting (a package arrived): resets the app's stall watch */
  | { type: "alive" };

/** The labels shown while the worker starts (it can take a while on a first visit). */
export const BOOT_LABELS: Record<BootStage, string> = {
  runtime: "Setting up the workbench",
  packages: "Fetching the tools",
  source: "Reading Nodule's recipes",
  ready: "Ready",
};

/** Progress over the whole wait: the boot takes the first part, the stone the rest. */
export function overall(boot: BootStage | null, fraction: number | null): number {
  const bootShare = { runtime: 0.02, packages: 0.06, source: 0.1, ready: 0.12 } as const;
  if (boot !== "ready") return boot ? bootShare[boot] : 0;
  return 0.12 + 0.88 * Math.min(1, Math.max(0, fraction ?? 0));
}
