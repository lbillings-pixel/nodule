// A stalled start is given up (audit 2026-12-08, item 7): no word from the worker for
// Maker.stallMs ends it with Stalled. Negative control: a slow start that keeps sending
// words (stages, packages arriving) is never cut off, however long it takes in all.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: ((e: { message: string }) => void) | null = null;
  terminated = false;
  constructor() {
    FakeWorker.all.push(this);
  }
  postMessage(): void {}
  terminate(): void {
    this.terminated = true;
  }
  say(data: unknown): void {
    this.onmessage?.({ data });
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  FakeWorker.all = [];
  vi.stubGlobal("Worker", FakeWorker);
  vi.stubGlobal("location", { href: "http://localhost/", search: "" });
  vi.stubGlobal("fetch", async () => ({ ok: true, json: async () => ({ zip: "gen.zip" }) }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function fresh() {
  vi.resetModules();
  const mod = await import("../src/maker/client");
  return { m: new mod.Maker(), Stalled: mod.Stalled };
}

describe("a stalled start", () => {
  it("is given up after stallMs of silence, rejecting the stone with Stalled", async () => {
    const { m, Stalled } = await fresh();
    const made = m.make({ family: "a", sheet: 1, index: 0 }, () => {});
    await vi.waitFor(() => expect(FakeWorker.all.length).toBe(1));
    const w = FakeWorker.all[0]!;
    w.say({ type: "stage", stage: "runtime", seconds: 0 });
    vi.advanceTimersByTime(m.stallMs - 1);
    expect(w.terminated).toBe(false);
    vi.advanceTimersByTime(2);
    expect(w.terminated).toBe(true);
    await expect(made).rejects.toBeInstanceOf(Stalled);
  });

  it("(control) is never cut off while words keep coming, even past stallMs in all", async () => {
    const { m } = await fresh();
    const made = m.make({ family: "a", sheet: 1, index: 0 }, () => {});
    await vi.waitFor(() => expect(FakeWorker.all.length).toBe(1));
    const w = FakeWorker.all[0]!;
    w.say({ type: "stage", stage: "packages", seconds: 0 });
    for (let i = 0; i < 6; i++) {
      vi.advanceTimersByTime(m.stallMs * 0.9);
      w.say({ type: "alive" });
    }
    w.say({ type: "stage", stage: "ready", seconds: 1 });
    // ready: the stall watch is off; a long stone is not a stall
    vi.advanceTimersByTime(m.stallMs * 3);
    expect(w.terminated).toBe(false);
    w.say({ type: "done", job: 1, stone: { id: "a1-01" }, seconds: 1 });
    await expect(made).resolves.toMatchObject({ seconds: 1 });
  });
});
