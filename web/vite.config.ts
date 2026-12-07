import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { PYODIDE } from "./src/maker/runtime";

/** sw.js from src/sw.ts, with the build's version and app shell filled in: the shell
 * is index.html plus the hashed scripts, styles and the Latin fonts (other scripts'
 * fonts are kept as they are used). */
function serviceWorker(): Plugin {
  return {
    name: "nodule-service-worker",
    enforce: "post",
    apply: "build",
    generateBundle(_, bundle) {
      const sw = bundle["sw.js"];
      if (!sw || sw.type !== "chunk") throw new Error("no sw.js chunk");
      const shell = Object.keys(bundle)
        .filter((f) => f !== "sw.js" && (f === "index.html" || /^app\/.+\.(js|css)$/.test(f) || /^app\/[a-z]+-latin-[^e].*\.woff2$/.test(f)))
        .sort();
      const html = bundle["index.html"];
      const text = html && html.type === "asset" ? String(html.source) : "";
      let h = 0x811c9dc5; // FNV-1a over the shell's names (content-hashed) and index.html
      for (const ch of shell.join("\n") + text) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
      sw.code = sw.code
        .replaceAll("__VERSION__", JSON.stringify(h.toString(16).padStart(8, "0")))
        .replaceAll("__SHELL__", JSON.stringify(shell))
        .replaceAll("__PYODIDE__", JSON.stringify(PYODIDE));
    },
  };
}

export default defineConfig({
  base: "./",
  worker: { format: "es" },
  plugins: [serviceWorker()],
  build: {
    target: "es2022",
    assetsDir: "app",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 200,
    rollupOptions: {
      input: { index: "index.html", sw: "src/sw.ts" },
      output: { entryFileNames: (c) => (c.name === "sw" ? "sw.js" : "app/[name]-[hash].js") },
    },
  },
  server: { port: 5181, strictPort: true },
  preview: { port: 5182, strictPort: true },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
