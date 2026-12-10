// Run Python inside Pyodide in a headless Chrome (its own profile; kills only the
// Chrome it started), with the generator zip unpacked as in the app's worker.
// usage: node web/tools/pyodide_run.mjs <generator.zip> <script.py> [out]
//   The script's last expression must be a str; it is printed, or, if it starts with
//   "base64:", decoded and written to [out]. Serves the zip from a tiny local server.
// env: PYRUN_WORKER=1 runs it in a module worker (as the app does) instead of the page;
//   PYRUN_FLAGS="--a --b" adds Chrome switches (e.g. the app checks' software GL).
//   PYRUN_TIMEOUT_S=900 waits longer for the result (default 300 s).
import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [zipPath, scriptPath, out] = process.argv.slice(2);
const runtime = readFileSync(new URL("../src/maker/runtime.ts", import.meta.url), "utf-8");
const PYODIDE = /PYODIDE = "([^"]+)"/.exec(runtime)[1];
const PACKAGES = /PACKAGES = (\[[^\]]+\])/.exec(readFileSync(new URL("../src/maker/worker.ts", import.meta.url), "utf-8"))[1];
const zip = readFileSync(zipPath);
const script = readFileSync(scriptPath, "utf-8");
const body = `
const t0 = performance.now();
const { loadPyodide } = await import("${PYODIDE}pyodide.mjs");
const py = await loadPyodide({ indexURL: "${PYODIDE}" });
await py.loadPackage(${PACKAGES}, { messageCallback: () => {} });
const t1 = performance.now();
const r = await fetch("/gen.zip");
py.unpackArchive(await r.arrayBuffer(), "zip", { extractDir: "/home/pyodide/gen" });
const script = await (await fetch("/script.py")).text();
let result;
try { result = { ok: String(py.runPython(script)), boot_s: (t1 - t0) / 1000 }; }
catch (e) { result = { error: String(e) }; }
`;
const inWorker = process.env.PYRUN_WORKER === "1";
const page = inWorker
  ? `<!doctype html><script type="module">
const w = new Worker("/worker.js", { type: "module" });
w.onmessage = (e) => { window.result = e.data; };
w.onerror = (e) => { window.result = { error: "worker: " + e.message }; };
</script>`
  : `<!doctype html><script type="module">${body}
window.result = result;
</script>`;
const worker = `${body}
postMessage(result);`;
const server = createServer((req, res) => {
  const out = req.url === "/" ? page : req.url === "/worker.js" ? worker : req.url === "/gen.zip" ? zip : req.url === "/script.py" ? script : null;
  const type = req.url === "/" ? "text/html" : req.url === "/worker.js" ? "text/javascript" : "application/octet-stream";
  res.writeHead(out ? 200 : 404, { "content-type": type, "cache-control": "no-store" });
  res.end(out ?? "");
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const port = server.address().port;

const profile = join(tmpdir(), `nodule-pyodide-run-${process.pid}`);
mkdirSync(profile, { recursive: true });
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const chrome = spawn(CHROME, ["--headless=new", `--user-data-dir=${profile}`, "--no-first-run", "--disable-extensions", "--remote-debugging-port=0", ...(process.env.PYRUN_FLAGS?.split(" ").filter(Boolean) ?? []), "about:blank"], { stdio: "ignore" });
const kill = () => { try { execFileSync("taskkill", ["/T", "/F", "/PID", String(chrome.pid)], { stdio: "ignore" }); } catch {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let code = 1;
try {
  const portFile = join(profile, "DevToolsActivePort");
  for (let i = 0; !existsSync(portFile) && i < 100; i++) await sleep(100);
  const [dport, path] = readFileSync(portFile, "utf-8").trim().split("\n");
  const ws = new WebSocket(`ws://127.0.0.1:${dport}${path}`);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
  const send = (method, params = {}, sessionId) => new Promise((r) => { const n = ++id; waiting.set(n, r); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
  const { result: { targetId } } = await send("Target.createTarget", { url: `http://127.0.0.1:${port}/` });
  const { result: { sessionId } } = await send("Target.attachToTarget", { targetId, flatten: true });
  for (let i = 0; i < 2 * Number(process.env.PYRUN_TIMEOUT_S ?? 300); i++) {
    const m = await send("Runtime.evaluate", { expression: "window.result && JSON.stringify(window.result)", returnByValue: true }, sessionId);
    const v = m.result?.result?.value;
    if (v) {
      const r = JSON.parse(v);
      if (r.error) console.log("python error:", r.error);
      else if (r.ok.startsWith("base64:") && out) { writeFileSync(out, Buffer.from(r.ok.slice(7), "base64")); console.log(`wrote ${out} (boot ${r.boot_s.toFixed(1)} s)`); code = 0; }
      else { console.log(r.ok); code = 0; }
      break;
    }
    await sleep(500);
  }
  ws.close();
} finally {
  kill();
  server.close();
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
process.exit(code);
