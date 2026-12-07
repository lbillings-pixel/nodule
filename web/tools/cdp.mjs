// Drive one headless Chrome through a plan over the DevTools protocol: open pages at a
// size, wait, screenshot, evaluate, and print every console line and exception (the
// page's and its workers'). Kills only the Chrome it started.
// usage: node web/tools/cdp.mjs plan.json
// plan: { profile, timeout_s, steps: [{ url, w, h, mobile, wait_ms, shot, eval, until }] }
//   until: a JS expression polled every second until truthy (or the timeout)
import { spawn, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const plan = JSON.parse(readFileSync(process.argv[2], "utf-8"));
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
mkdirSync(plan.profile, { recursive: true });
const portFile = join(plan.profile, "DevToolsActivePort");
if (existsSync(portFile)) rmSync(portFile);
const chrome = spawn(CHROME, ["--headless=new", `--user-data-dir=${plan.profile}`, "--no-first-run", "--disable-extensions",
  "--remote-debugging-port=0", "--hide-scrollbars", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "about:blank"], { stdio: "ignore" });
process.on("uncaughtException", (e) => { console.log("cdp error", e?.message ?? e); kill(); process.exit(1); });
const kill = () => { try { execFileSync("taskkill", ["/T", "/F", "/PID", String(chrome.pid)], { stdio: "ignore" }); } catch {} };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const stamp = () => ((Date.now() - t0) / 1000).toFixed(1).padStart(6);

try {
  let tries = 0;
  while (!existsSync(portFile) && tries++ < 100) await sleep(100);
  const [port, path] = readFileSync(portFile, "utf-8").trim().split("\n");
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  let page = null;
  const waiting = new Map();
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const n = ++id;
    waiting.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params, sessionId }));
  });
  const enableSession = async (sid, kind) => {
    await send("Runtime.enable", {}, sid);
    if (kind === "page") {
      await send("Page.enable", {}, sid);
      await send("Log.enable", {}, sid);
    }
    await send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, sid).catch(() => {});
    await send("Runtime.runIfWaitingForDebugger", {}, sid).catch(() => {});
  };
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && waiting.has(m.id)) {
      const w = waiting.get(m.id);
      waiting.delete(m.id);
      m.error ? w.reject(new Error(m.error.message)) : w.resolve(m.result);
      return;
    }
    const who = m.sessionId === page ? "page" : "worker";
    if (m.method === "Runtime.consoleAPICalled")
      console.log(`${stamp()} [${who} ${m.params.type}]`, m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 2000));
    else if (m.method === "Runtime.exceptionThrown")
      console.log(`${stamp()} [${who} EXCEPTION]`, (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 2000));
    else if (m.method === "Log.entryAdded") console.log(`${stamp()} [log ${m.params.entry.level}]`, m.params.entry.text.slice(0, 500), m.params.entry.url ?? "");
    else if (m.method === "Target.attachedToTarget") {
      console.log(`${stamp()} [attach ${m.params.targetInfo.type}] ${m.params.targetInfo.url.slice(0, 120)}`);
      enableSession(m.params.sessionId, m.params.targetInfo.type).catch((e) => console.log("attach failed", e.message));
    }
  };
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  page = (await send("Target.attachToTarget", { targetId, flatten: true })).sessionId;
  await enableSession(page, "page");
  const deadline = t0 + (plan.timeout_s ?? 600) * 1000;
  for (const s of plan.steps) {
    if (s.w) await send("Emulation.setDeviceMetricsOverride", { width: s.w, height: s.h ?? 900, deviceScaleFactor: s.dpr ?? 1, mobile: Boolean(s.mobile) }, page);
    if (s.url) {
      await send("Page.navigate", { url: s.url }, page);
      console.log(`${stamp()} [nav] ${s.url}`);
    }
    if (s.wait_ms) await sleep(s.wait_ms);
    if (s.until) {
      while (Date.now() < deadline) {
        const r = await send("Runtime.evaluate", { expression: s.until, returnByValue: true }, page);
        if (r.result?.value) break;
        await sleep(1000);
      }
    }
    if (s.eval) {
      const r = await send("Runtime.evaluate", { expression: s.eval, returnByValue: true, awaitPromise: true }, page);
      console.log(`${stamp()} [eval]`, JSON.stringify(r.result?.value ?? r.exceptionDetails?.text).slice(0, 4000));
    }
    if (s.shot) {
      const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: Boolean(s.full) }, page);
      writeFileSync(s.shot, Buffer.from(r.data, "base64"));
      console.log(`${stamp()} [shot] ${s.shot}`);
    }
  }
  ws.close();
} catch (e) {
  console.log("cdp error", e?.message ?? e);
} finally {
  kill();
}
