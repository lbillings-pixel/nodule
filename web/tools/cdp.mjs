// Drive one headless Chrome through a plan over the DevTools protocol: open pages at a
// size, wait, screenshot, evaluate, and print every console line and exception (the
// page's and its workers'). Kills only the Chrome it started.
// usage: node web/tools/cdp.mjs plan.json
// plan: { profile, timeout_s, gpu?, throttle?, net?, attach?, sw_net?, net_top?, args?, steps: [{ url, w, h, mobile, wait_ms, keys, shot, eval, until, net }] }
//   until: a JS expression polled every second until truthy (or the timeout)
//   args: extra Chrome switches (e.g. a dead proxy to test offline use)
//   net: print the network tally since the last `net` step (page, its workers and the
//   service worker; bytes counted only for responses that did not come from the
//   service worker or the HTTP cache), then reset it
import { spawn, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const plan = JSON.parse(readFileSync(process.argv[2], "utf-8"));
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
mkdirSync(plan.profile, { recursive: true });
const portFile = join(plan.profile, "DevToolsActivePort");
if (existsSync(portFile)) rmSync(portFile);
const chrome = spawn(CHROME, ["--headless=new", `--user-data-dir=${plan.profile}`, "--no-first-run", "--disable-extensions",
  "--remote-debugging-port=0", "--hide-scrollbars",
  // gpu: the real graphics card, as a visitor's browser has; else software GL, whose
  // CPU drawing competes with the stone maker (a worker ran about 1.5x slower beside
  // the old animated dial; round 3)
  ...(plan.gpu ? ["--use-angle=d3d11", "--use-gl=angle", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]),
  ...(plan.args ?? []), "about:blank"], { stdio: "ignore" });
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
    // sent together, in order, without waiting on each (a paused service worker
    // answers some of them only once it runs)
    const calls = [send("Runtime.enable", {}, sid), send("Network.enable", {}, sid)];
    if (kind === "page") calls.push(send("Page.enable", {}, sid), send("Log.enable", {}, sid));
    if (kind !== "service_worker" && plan.attach !== false) calls.push(send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, sid));
    // throttle: slow the CPU of the page and of each worker (Emulation.setCPUThrottlingRate)
    if (plan.throttle)
      calls.push(send("Emulation.setCPUThrottlingRate", { rate: plan.throttle }, sid)
        .then(() => console.log(`${stamp()} [throttle ${plan.throttle}x] ${kind}`))
        .catch((e) => console.log(`${stamp()} [throttle failed] ${kind}: ${e.message}`)));
    // net: emulate a slow connection on each session, e.g. { down_kbps: 2000, latency_ms: 80 }
    if (plan.net && kind !== "service_worker")
      calls.push(send("Network.emulateNetworkConditions", { offline: false, latency: plan.net.latency_ms ?? 0,
        downloadThroughput: (plan.net.down_kbps * 1000) / 8, uploadThroughput: (plan.net.up_kbps ?? plan.net.down_kbps) * 125 }, sid)
        .then(() => console.log(`${stamp()} [net ${plan.net.down_kbps} kbit/s] ${kind}`))
        .catch((e) => console.log(`${stamp()} [net failed] ${kind}: ${e.message}`)));
    calls.push(send("Runtime.runIfWaitingForDebugger", {}, sid));
    await Promise.allSettled(calls);
  };
  const net = new Map(); // `${session} ${request}` -> { url, sw, cache, bytes, failed }
  const tally = () => {
    const all = [...net.values()];
    // one entry per URL: a request a service worker passes on shows in both sessions
    const urls = new Map();
    for (const r of all.filter((r) => !r.sw && !r.cache && !r.failed && r.url.startsWith("http")))
      if ((urls.get(r.url)?.bytes ?? -1) < (r.bytes ?? 0)) urls.set(r.url, r);
    const byNet = [...urls.values()];
    const bytes = byNet.reduce((a, r) => a + (r.bytes ?? 0), 0);
    const big = byNet.sort((a, b) => (b.bytes ?? 0) - (a.bytes ?? 0)).slice(0, plan.net_top ?? 6).map((r) => `${r.url.split("/").pop()?.slice(0, 40)} ${((r.bytes ?? 0) / 1e6).toFixed(2)}`);
    return `requests ${all.length}, from service worker ${all.filter((r) => r.sw).length}, from HTTP cache ${all.filter((r) => r.cache).length}, failed ${all.filter((r) => r.failed).length} [${[...new Set(all.filter((r) => r.failed).map((r) => r.url.split("/").slice(-2).join("/").slice(0, 50)))].join(", ")}], over the network ${byNet.length} URLs (${(bytes / 1e6).toFixed(2)} MB) ${big.join("; ")}`;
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
    const key = `${m.sessionId} ${m.params?.requestId}`;
    if (m.method === "Network.requestWillBeSent") net.set(key, { url: m.params.request.url });
    else if (m.method === "Network.responseReceived" && net.has(key))
      Object.assign(net.get(key), { sw: m.params.response.fromServiceWorker, cache: m.params.response.fromDiskCache || m.params.response.fromPrefetchCache });
    else if (m.method === "Network.loadingFinished" && net.has(key)) net.get(key).bytes = m.params.encodedDataLength;
    else if (m.method === "Network.loadingFailed" && net.has(key)) net.get(key).failed = true;
    else if (m.method === "Target.targetCreated" && m.params.targetInfo.type === "service_worker")
      send("Target.attachToTarget", { targetId: m.params.targetInfo.targetId, flatten: true })
        .then((r) => { console.log(`${stamp()} [attach service_worker]`); return enableSession(r.sessionId, "service_worker"); })
        .catch(() => {});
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
  if (plan.sw_net) await send("Target.setDiscoverTargets", { discover: true }); // also the service worker's own fetches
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
    if (s.cdp) console.log(`${stamp()} [cdp] ${s.cdp[0]}`, JSON.stringify(await send(s.cdp[0], s.cdp[1] ?? {}, page)).slice(0, 200)); // e.g. ["Network.clearBrowserCache"]
    if (s.wait_ms) await sleep(s.wait_ms);
    for (const key of s.keys ?? []) {
      // a key press: "Tab", "Shift+Tab", "Enter", " ", "ArrowRight", "Escape"
      const shift = key.startsWith("Shift+");
      const k = shift ? key.slice(6) : key;
      const codes = { Tab: 9, Enter: 13, " ": 32, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
      const base = { key: k, code: k === " " ? "Space" : k, windowsVirtualKeyCode: codes[k] ?? 0, modifiers: shift ? 8 : 0 };
      await send("Input.dispatchKeyEvent", { type: "keyDown", ...base, ...(k === "Enter" ? { text: String.fromCharCode(13) } : k === " " ? { text: " " } : {}) }, page);
      await send("Input.dispatchKeyEvent", { type: "keyUp", ...base }, page);
      await sleep(120);
    }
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
    if (s.net) {
      console.log(`${stamp()} [net] ${tally()}`);
      net.clear();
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
