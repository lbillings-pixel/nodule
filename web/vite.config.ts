import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "./",
  worker: { format: "es" },
  build: { target: "es2022", assetsDir: "app", assetsInlineLimit: 0, chunkSizeWarningLimit: 200 },
  server: { port: 5181, strictPort: true },
  preview: { port: 5182, strictPort: true },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
