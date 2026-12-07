/// <reference lib="webworker" />
// The stone-making worker: Pyodide with Nodule's generator (ADR 0024 s.9). One stone
// at a time; the app cancels by ending this worker.
import type { Download, FromWorker, ToWorker } from "./protocol";

declare const self: DedicatedWorkerGlobalScope;

const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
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

function downloads(): Download[] {
  return (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).map((e) => ({
    name: e.name,
    transfer: e.transferSize,
    encoded: e.encodedBodySize,
    decoded: e.decodedBodySize,
  }));
}

async function boot(generator: string): Promise<Pyodide> {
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
  await py.loadPackage(PACKAGES, { messageCallback: () => {} });
  post({ type: "stage", stage: "source", seconds: lap() });
  const r = await fetch(generator);
  if (!r.ok) throw new Error(`generator ${generator}: ${r.status}`);
  py.unpackArchive(await r.arrayBuffer(), "zip", { extractDir: "/home/pyodide/gen" });
  py.runPython("import sys; sys.path.insert(0, '/home/pyodide/gen'); import app_stone, nodule.variety, nodule.sheet");
  const python = String(
    py.runPython("import sys, numpy, scipy; f'Python {sys.version.split()[0]}, numpy {numpy.__version__}, scipy {scipy.__version__}'"),
  );
  post({ type: "stage", stage: "ready", seconds: lap(), downloads: downloads(), python });
  return py;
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
      post({ type: "done", job: m.job, stone: JSON.parse(json), seconds: (performance.now() - t) / 1000 });
    } catch (err) {
      const s = String((err as Error)?.stack ?? (err as Error)?.message ?? err);
      post({ type: "error", job: m.job, message: s.slice(-2000) });
    }
  }
};
