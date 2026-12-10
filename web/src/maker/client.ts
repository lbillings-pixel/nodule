// The app's side of stone making: starts the worker on demand, makes one stone at a
// time, reports progress, and cancels by ending the worker (a new one starts next time;
// its downloads then come from the browser's cache).
import { formatId, type MadeStone, type StoneAddress } from "../data/stones";
import { params } from "../ui/dom";
import type { BootStage, Download, FromWorker, Generator, SawFaceOut, VolumeMetaOut } from "./protocol";

export class Cancelled extends Error {
  constructor() {
    super("canceled");
  }
}

/** The worker's start stalled: no word from it (a stage, or a package arriving) for
 * Maker.stallMs. Most likely a lost or very slow connection. */
export class Stalled extends Error {
  constructor() {
    super("The drawing tools stopped arriving.");
  }
}

export interface Progress {
  boot: BootStage | null;
  fraction: number | null; // through the stone itself, once booted
  label: string;
  eta?: number | null; // seconds left (agatesim's estimate), when it has one
}

export interface BootInfo {
  seconds: Partial<Record<BootStage, number>>;
  downloads: Download[];
  python: string;
  parts?: { fetch: number; unpack: number; imports: number; compiled: boolean };
}

/** A volume's forecast (ADR 0026 s.2), after the stone is grown and a few slices cut. */
export interface Forecast {
  slices: number;
  perSliceS: number;
  forecastS: number; // seconds the rest will take
  seconds: number; // spent so far (drawing, growing, the first slices)
}

export interface BuiltVolume {
  meta: VolumeMetaOut;
  rgba: Uint8Array;
  t: Uint8Array;
  seconds: number; // the whole build
}

type Pending = {
  job: number;
  /** the job's last word ("done", "volume-done" or "face-done") */
  finish: (m: FromWorker) => void;
  reject: (e: Error) => void;
  onProgress: (p: Progress) => void;
  onForecast?: (m: Extract<FromWorker, { type: "forecast" }>) => void;
  /** the stone a volume is being built of */
  id?: string;
};

export class Maker {
  private worker: Worker | null = null;
  private stage: BootStage | null = null;
  private pending: Pending | null = null;
  private jobs = 0;
  private generator: Promise<Generator> | null = null;
  bootInfo: BootInfo = { seconds: {}, downloads: [], python: "" };
  /** the worker's WebAssembly memory after each stone made, in bytes (for ?debug) */
  wasmBytes: number[] = [];
  onBoot: ((stage: BootStage) => void) | null = null;
  /** An idle maker ends after this long, which gives its memory back (owner, 2026-12-07:
   * the WebAssembly heap keeps its high-water mark while the worker lives, about 0.5-0.9
   * GB; ending the worker returns it at once; the next stone pays a restart, about 6 s). */
  idleMs = 60_000;
  /** While a drawn stone's 3D view is open (`stay`) and the maker holds a grown stone,
   * the idle maker waits this long instead: it holds the grown stone, from which a full preview at the saw is cut in
   * seconds (ADR 0026 s.3); ended, the stone is grown again first. Effective. */
  stayMs = 600_000;
  private staying = 0;
  private held: string | null = null;
  private heldFns = new Set<() => void>();
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  /** A start that sends no word for this long is given up (Stalled). Effective. The
   * worker sends a word as download bytes arrive (worker.ts wraps fetch), but Pyodide's
   * packages arrive whole (no bytes seen until a file is complete, apparently its
   * integrity check), so the longest silence is the largest package, scipy (13.9 MB):
   * measured 29.4 s at 3 Mbit/s (2026-12-10, cold profile, throttled). 10 minutes
   * allows a connection down to about 0.2 Mbit/s; anything slower is a stall. */
  stallMs = 600_000;
  /** the longest silence while the worker started, in seconds (for ?debug checks) */
  maxSilenceS = 0;
  private lastWord = 0;
  /** when each word came while starting (seconds since the page opened; for ?debug checks) */
  wordLog: number[] = [];
  private stallTimer: ReturnType<typeof setTimeout> | null = null;

  get booted(): boolean {
    return this.stage === "ready";
  }

  get busy(): boolean {
    return this.pending !== null;
  }

  /** The stone the worker holds grown (the last one made, or grown for a 3D view or a
   * face), or null: a face or a 3D view of it needs no growing. */
  get heldId(): string | null {
    return this.held;
  }

  private setHeld(id: string | null): void {
    if (id === this.held) return;
    this.held = id;
    for (const fn of [...this.heldFns]) fn();
  }

  /** Hear when the held stone changes (a page's forecasts depend on it). Returns the way
   * to stop hearing. */
  onHeld(fn: () => void): () => void {
    this.heldFns.add(fn);
    return () => void this.heldFns.delete(fn);
  }

  private generatorUrl(): Promise<Generator> {
    const url = (zip: string): string => new URL(`${import.meta.env.BASE_URL}gen/${zip}`, location.href).href;
    this.generator ??= fetch(`${import.meta.env.BASE_URL}gen/manifest.json`)
      .then((r) => {
        if (!r.ok) throw new Error("The generator bundle is missing (run web/tools/build_assets.py).");
        return r.json() as Promise<{ zip: string; pyc?: { zip: string; magic: string } }>;
      })
      .then((m) => ({
        source: url(m.zip),
        // ?source keeps to the source zip (to compare start-up times)
        compiled: m.pyc && !params().has("source") ? { url: url(m.pyc.zip), magic: m.pyc.magic } : undefined,
      }));
    // a failed fetch is not kept: the next stone asks again
    this.generator.catch(() => {
      this.generator = null;
    });
    return this.generator;
  }

  /** Start the worker and its downloads ahead of the first stone. */
  async warm(): Promise<void> {
    this.holdIdle();
    if (this.worker) return;
    const gen = await this.generatorUrl();
    if (this.worker) return;
    const w = new Worker(new URL("./worker.ts", import.meta.url), { type: "module", name: "nodule-maker" });
    this.worker = w;
    this.stage = null;
    w.onmessage = (e: MessageEvent<FromWorker>) => this.receive(e.data);
    w.onerror = (e) => this.fail(new Error(e.message || "The stone maker stopped."));
    w.postMessage({ type: "boot", generator: gen });
    this.watchStall();
  }

  /** (Re)arm the stall watch while the worker starts; off once it is ready. */
  private watchStall(): void {
    const now = performance.now();
    if (this.lastWord) this.maxSilenceS = Math.max(this.maxSilenceS, (now - this.lastWord) / 1000);
    if (this.wordLog.length < 2000) this.wordLog.push(Math.round(now) / 1000);
    this.lastWord = now;
    if (this.stallTimer !== null) clearTimeout(this.stallTimer);
    this.stallTimer = null;
    if (!this.worker || this.stage === "ready") return;
    this.stallTimer = setTimeout(() => this.fail(new Stalled()), this.stallMs);
  }

  private receive(m: FromWorker): void {
    const p = this.pending;
    switch (m.type) {
      case "alive":
        this.watchStall();
        return;
      case "stage":
        this.stage = m.stage;
        this.watchStall();
        this.bootInfo.seconds[m.stage] = m.seconds;
        if (m.downloads) this.bootInfo.downloads = m.downloads;
        if (m.python) this.bootInfo.python = m.python;
        if (m.parts) this.bootInfo.parts = m.parts;
        this.onBoot?.(m.stage);
        p?.onProgress({ boot: m.stage, fraction: 0, label: "" });
        if (m.stage === "ready" && !p) this.armIdle();
        return;
      case "progress":
        if (p && m.job === p.job) p.onProgress({ boot: "ready", fraction: m.fraction, label: m.label, eta: m.eta });
        return;
      case "forecast":
        if (p && m.job === p.job) {
          this.setHeld(p.id ?? null); // grown for the volume: held from here on
          p.onForecast?.(m);
        }
        return;
      case "done":
      case "volume-done":
      case "face-done":
        if (p && m.job === p.job) {
          this.pending = null;
          if (m.type === "done") this.setHeld(m.stone.id);
          if (m.type === "face-done") this.setHeld(m.face.id);
          if (m.wasmBytes) this.wasmBytes.push(m.wasmBytes);
          this.armIdle();
          p.finish(m);
        }
        return;
      case "error":
        if (m.job === null || (p && m.job === p.job)) this.fail(new Error(m.message), m.job === null);
        return;
    }
  }

  private fail(e: Error, restart = true): void {
    const p = this.pending;
    this.pending = null;
    this.setHeld(null); // a job that failed may have dropped the held stone: assume it has
    if (restart) this.stop();
    else this.armIdle(); // a stone that failed leaves the worker idle: it still ends in time
    p?.reject(e);
  }

  private holdIdle(): void {
    if (this.idleTimer !== null) clearTimeout(this.idleTimer);
    this.idleTimer = null;
  }

  private armIdle(): void {
    this.holdIdle();
    // the longer wait only for a maker that holds a grown stone (an empty one, e.g. warmed
    // as the app opens, ends after its usual minute)
    this.idleTimer = setTimeout(() => this.release(), this.staying > 0 && this.heldId ? this.stayMs : this.idleMs);
  }

  /** A drawn stone's 3D view is open (true) or closed again (false): while one is, the
   * idle maker waits `stayMs` before it ends. */
  stay(on: boolean): void {
    this.staying = Math.max(0, this.staying + (on ? 1 : -1));
    if (this.worker && !this.pending && this.stage === "ready") this.armIdle();
  }

  /** The visitor left the workbench with no stone being made: the idle maker's wait starts
   * again from now, so the stone's page finds the grown stone still held for a minute
   * (owner, 2026-12-10; ADR 0026 s.3). No-op while a stone is being made or the maker
   * starts (its wait begins when it is ready). */
  rest(): void {
    if (this.worker && !this.pending && this.stage === "ready") this.armIdle();
  }

  /** End an idle maker now, giving its memory back (no-op while a stone is being made). */
  release(): void {
    if (this.pending) return;
    this.holdIdle();
    this.stop();
  }

  private stop(): void {
    this.lastWord = 0;
    if (this.stallTimer !== null) clearTimeout(this.stallTimer);
    this.stallTimer = null;
    this.worker?.terminate();
    this.worker = null;
    this.stage = null;
    this.setHeld(null);
  }

  /** Make one stone. Rejects with Cancelled if cancel() is called first. */
  async make(address: StoneAddress, onProgress: (p: Progress) => void): Promise<{ stone: MadeStone; seconds: number }> {
    if (this.pending) throw new Error("Already making a stone.");
    this.holdIdle();
    await this.warm();
    this.holdIdle();
    const job = ++this.jobs;
    const done = new Promise<{ stone: MadeStone; seconds: number }>((resolve, reject) => {
      const finish = (m: FromWorker): void => {
        if (m.type === "done") resolve({ stone: m.stone, seconds: m.seconds });
      };
      this.pending = { job, finish, reject, onProgress };
    });
    onProgress({ boot: this.stage, fraction: 0, label: "" });
    this.worker!.postMessage({ type: "make", job, address });
    return done;
  }

  /** A drawn stone's 3D volume (ADR 0026 s.2). The worker grows the stone and cuts a few
   * slices; `goOn` hears the forecast and says whether to cut the rest (false: the job is
   * cancelled, as by cancel()). Rejects with Cancelled if cancelled. */
  async volume(
    address: StoneAddress,
    recipe: string | undefined,
    onProgress: (p: Progress) => void,
    goOn: (f: Forecast) => Promise<boolean>,
  ): Promise<BuiltVolume> {
    if (this.pending) throw new Error("Already making a stone.");
    this.holdIdle();
    await this.warm();
    this.holdIdle();
    const job = ++this.jobs;
    const t0 = performance.now();
    const done = new Promise<BuiltVolume>((resolve, reject) => {
      const finish = (m: FromWorker): void => {
        if (m.type === "volume-done")
          resolve({ meta: m.meta, rgba: new Uint8Array(m.rgba), t: new Uint8Array(m.t), seconds: (performance.now() - t0) / 1000 });
      };
      const onForecast = (m: Extract<FromWorker, { type: "forecast" }>): void => {
        const f: Forecast = { slices: m.slices, perSliceS: m.perSliceS, forecastS: m.forecastS, seconds: m.seconds };
        void goOn(f).then((yes) => {
          if (this.pending?.job !== job) return; // cancelled meanwhile
          if (yes) this.worker?.postMessage({ type: "volume-go", job });
          else this.cancel();
        });
      };
      this.pending = { job, finish, reject, onProgress, onForecast, id: formatId(address) };
    });
    onProgress({ boot: this.stage, fraction: 0, label: "" });
    this.worker!.postMessage({ type: "volume", job, address, recipe });
    return done;
  }

  /** A full quick preview at the saw (ADR 0026 s.3): the stone's face `offsetMm` along
   * the recipe cut's normal from the recipe's own cut. From the held stone in seconds
   * (`heldId`), else the stone is drawn and grown first. `trust`: the kept recipe is
   * this generator's, so it is read in place of being drawn again. Rejects with
   * Cancelled if cancelled. */
  async face(
    address: StoneAddress,
    offsetMm: number,
    recipe: string | undefined,
    trust: boolean,
    onProgress: (p: Progress) => void,
  ): Promise<{ face: SawFaceOut; seconds: number }> {
    if (this.pending) throw new Error("Already making a stone.");
    this.holdIdle();
    await this.warm();
    this.holdIdle();
    const job = ++this.jobs;
    const t0 = performance.now();
    const done = new Promise<{ face: SawFaceOut; seconds: number }>((resolve, reject) => {
      const finish = (m: FromWorker): void => {
        if (m.type === "face-done") resolve({ face: m.face, seconds: (performance.now() - t0) / 1000 });
      };
      this.pending = { job, finish, reject, onProgress };
    });
    onProgress({ boot: this.stage, fraction: 0, label: "" });
    this.worker!.postMessage({ type: "face", job, address, offsetMm, recipe, trust });
    return done;
  }

  /** The generator's bundle name (it carries the source's hash): stored with a volume, so
   * one drawn by another generator is not shown as this stone. */
  async generatorId(): Promise<string> {
    const g = await this.generatorUrl();
    return g.source.split("/").pop() ?? "";
  }

  /** Stop the stone being made (the worker ends; the next stone starts a new one). */
  cancel(): void {
    const p = this.pending;
    this.pending = null;
    this.stop();
    p?.reject(new Cancelled());
  }
}

export const maker = new Maker();
