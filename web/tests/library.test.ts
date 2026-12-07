// The phone library (owner, 2026-12-07): phones show stones drawn ahead of time.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50]);

function stub(coarse: boolean, search = ""): void {
  vi.stubGlobal("location", { href: `http://localhost/${search}`, search, hash: "" });
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: coarse && q.includes("coarse") }));
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.endsWith("/a.json")) return { ok: true, json: async () => ["a10001-03", "a20002-12"] };
    if (url.endsWith("/t.json")) return { ok: false, json: async () => [] };
    if (url.endsWith("a10001-03.json")) return { ok: true, json: async () => ({ id: "a10001-03", summary: "s" }) };
    if (url.endsWith("a10001-03.webp")) return { ok: true, arrayBuffer: async () => WEBP.buffer };
    return { ok: false };
  });
}

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());

async function lib() {
  return import("../src/maker/library");
}

describe("the phone library", () => {
  it("is used on touch devices that cannot hover, and not on desktops", async () => {
    stub(true);
    expect((await lib()).usesLibrary()).toBe(true);
    stub(false);
    expect((await lib()).usesLibrary()).toBe(false);
  });

  it("can be forced either way for checks", async () => {
    stub(true, "?live");
    expect((await lib()).usesLibrary()).toBe(false);
    stub(false, "?library");
    expect((await lib()).usesLibrary()).toBe(true);
  });

  it("picks a stone of the family's index and knows what it holds", async () => {
    stub(true);
    const m = await lib();
    expect(await m.libraryAddress("a", 0.0)).toEqual({ family: "a", sheet: 10001, index: 2 });
    expect(await m.libraryAddress("a", 0.99)).toEqual({ family: "a", sheet: 20002, index: 11 });
    expect(await m.inLibrary({ family: "a", sheet: 10001, index: 2 })).toBe(true);
    // negative control: a number outside the library, and a family without one
    expect(await m.inLibrary({ family: "a", sheet: 10001, index: 3 })).toBe(false);
    expect(await m.libraryAddress("t", 0.5)).toBeNull();
  });

  it("returns a library stone as the maker would, its cut-out a WebP", async () => {
    stub(true);
    const m = await lib();
    const s = await m.libraryStone({ family: "a", sheet: 10001, index: 2 });
    expect(s.id).toBe("a10001-03");
    expect(s.library).toBe(true);
    expect(s.cutout.startsWith("UklGR")).toBe(true);
    const { pngUrl } = await import("../src/views/studio");
    expect(pngUrl(s.cutout).startsWith("data:image/webp;base64,")).toBe(true);
    expect(pngUrl("iVBORw0KGgo").startsWith("data:image/png;base64,")).toBe(true);
    await expect(m.libraryStone({ family: "a", sheet: 99999, index: 0 })).rejects.toThrow();
  });
});
