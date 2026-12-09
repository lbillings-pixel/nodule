/// <reference lib="webworker" />
// The stone-making worker: Pyodide with Nodule's generator (ADR 0024 s.9). One stone
// at a time; the app cancels by ending this worker.
import type { Download, FromWorker, Generator, ToWorker } from "./protocol";

declare const self: DedicatedWorkerGlobalScope;

import { PYODIDE } from "./runtime";
const PACKAGES = ["numpy", "scipy", "pydantic", "pillow", "tomli-w"];

interface PyProxy {
  (...args: unknown[]): unknown;
  destroy(): void;
}
interface Pyodide {
  loadPackage(names: string[], opts?: { messageCallback?: (m: string) => void }): Promise<void>;
  unpackArchive(buf: ArrayBuffer, format: string, opts: { extractDir: string }): void;
  runPython(code: string): unknown;
  pyimport(name: string): { make: PyProxy };
}

const post = (m: FromWorker): void => self.postMessage(m);
let ready: Promise<Pyodide> | null = null;

// The app's stall watch (client.ts) hears "alive" as bytes arrive, at most twice a
// second: every download in this worker goes through fetch. Pyodide's runtime and the
// generator stream (a word every half second while they move); its packages arrive
// whole, so each is one word when it lands (measured; client.ts stallMs).
let lastAlive = 0;
const realFetch = self.fetch.bind(self);
self.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const res = await realFetch(input, init);
  post({ type: "alive" });
  if (!res.body) return res;
  const body = res.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, out) {
        const now = performance.now();
        if (now - lastAlive > 500) {
          lastAlive = now;
          post({ type: "alive" });
        }
        out.enqueue(chunk);
      },
    }),
  );
  const copy = new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
  Object.defineProperty(copy, "url", { value: res.url }); // some loaders read it
  return copy;
};

function downloads(): Download[] {
  return (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).map((e) => ({
    name: e.name,
    transfer: e.transferSize,
    encoded: e.encodedBodySize,
    decoded: e.decodedBodySize,
  }));
}

async function boot(generator: Generator): Promise<Pyodide> {
  let t = performance.now();
  const lap = (): number => {
    const s = (performance.now() - t) / 1000;
    t = performance.now();
    return s;
  };
  post({ type: "stage", stage: "runtime", seconds: 0 });
  const mod = (await import(/* @vite-ignore */ `${PYODIDE}pyodide.mjs`)) as {
    loadPyodide(o: { indexURL: string }): Promise<Pyodide>;
  };
  const py = await mod.loadPyodide({ indexURL: PYODIDE });
  post({ type: "stage", stage: "packages", seconds: lap() });
  await py.loadPackage(PACKAGES, { messageCallback: () => post({ type: "alive" }) });
  post({ type: "stage", stage: "source", seconds: lap() });
  // the compiled generator only if this Python reads its bytecode (else the source)
  const magic = String(py.runPython("import importlib.util; importlib.util.MAGIC_NUMBER.hex()"));
  const compiled = generator.compiled?.magic === magic;
  const url = compiled && generator.compiled ? generator.compiled.url : generator.source;
  let t1 = performance.now();
  const r = await fetch(url);
  if (!r.ok) throw new Error(`generator ${url}: ${r.status}`);
  const bytes = await r.arrayBuffer();
  const fetchS = (performance.now() - t1) / 1000;
  t1 = performance.now();
  py.unpackArchive(bytes, "zip", { extractDir: "/home/pyodide/gen" });
  const unpackS = (performance.now() - t1) / 1000;
  t1 = performance.now();
  py.runPython("import sys; sys.path.insert(0, '/home/pyodide/gen'); import app_stone, nodule.variety, nodule.sheet");
  const parts = { fetch: fetchS, unpack: unpackS, imports: (performance.now() - t1) / 1000, compiled };
  const python = String(
    py.runPython("import sys, numpy, scipy; f'Python {sys.version.split()[0]}, numpy {numpy.__version__}, scipy {scipy.__version__}'"),
  );
  post({ type: "stage", stage: "ready", seconds: lap(), downloads: downloads(), python, parts });
  return py;
}

/** Pyodide's WebAssembly memory, in bytes (its module's heap view; 0 if hidden). */
function wasmBytes(py: Pyodide): number {
  const mod = (py as unknown as { _module?: { HEAP8?: Int8Array } })._module;
  return mod?.HEAP8?.buffer.byteLength ?? 0;
}

self.onmessage = async (e: MessageEvent<ToWorker>) => {
  const m = e.data;
  if (m.type === "boot") {
    ready ??= boot(m.generator);
    ready.catch((err: unknown) => post({ type: "error", job: null, message: String((err as Error)?.stack ?? err) }));
    return;
  }
  if (m.type === "make") {
    try {
      if (!ready) throw new Error("worker not booted");
      const py = await ready;
      const t = performance.now();
      const send = (fraction: number | null, label: string, eta: number | null): void =>
        post({ type: "progress", job: m.job, fraction: fraction ?? null, label: String(label), eta: eta ?? null });
      const make = py.pyimport("app_stone").make;
      const { family, sheet, index } = m.address;
      const json = String(make(family, sheet, index, send));
      make.destroy();
      post({ type: "done", job: m.job, stone: JSON.parse(json), seconds: (performance.now() - t) / 1000, wasmBytes: wasmBytes(py) });
    } catch (err) {
      const s = String((err as Error)?.stack ?? (err as Error)?.message ?? err);
      post({ type: "error", job: m.job, message: s.slice(-2000) });
    }
  }
};
