// The stone maker gives its memory back when idle (owner, 2026-12-07): an idle worker
// ends after Maker.idleMs, or on release(); never while a stone is being made.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: ((e: { message: string }) => void) | null = null;
  terminated = false;
  sent: { type: string; job?: number }[] = [];
  constructor() {
    FakeWorker.all.push(this);
  }
  postMessage(m: { type: string; job?: number }): void {
    this.sent.push(m);
  }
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
  const { Maker } = await import("../src/maker/client");
  return new Maker();
}

describe("the idle stone maker", () => {
  it("ends a minute after it is ready with nothing to make", async () => {
    const m = await fresh();
    await m.warm();
    const w = FakeWorker.all[0]!;
    w.say({ type: "stage", stage: "ready", seconds: 1 });
    vi.advanceTimersByTime(m.idleMs - 1);
    expect(w.terminated).toBe(false);
    vi.advanceTimersByTime(2);
    expect(w.terminated).toBe(true);
    expect(m.booted).toBe(false);
  });

  it("never ends while a stone is being made, and ends a minute after it", async () => {
    const m = await fresh();
    const made = m.make({ kind: "t", seed: 1, index: 0 } as never, () => {});
    await vi.waitFor(() => expect(FakeWorker.all.length).toBe(1));
    const w = FakeWorker.all[0]!;
    w.say({ type: "stage", stage: "ready", seconds: 1 });
    vi.advanceTimersByTime(5 * m.idleMs); // a long stone
    expect(w.terminated).toBe(false);
    const job = w.sent.find((s) => s.type === "make")!.job;
    w.say({ type: "done", job, stone: {}, seconds: 300 });
    await made;
    vi.advanceTimersByTime(m.idleMs + 1);
    expect(w.terminated).toBe(true);
  });

  it("release() ends an idle maker at once but not a busy one (negative control)", async () => {
    const m = await fresh();
    const made = m.make({ kind: "t", seed: 1, index: 0 } as never, () => {});
    await vi.waitFor(() => expect(FakeWorker.all.length).toBe(1));
    const w = FakeWorker.all[0]!;
    m.release();
    expect(w.terminated).toBe(false);
    const job = w.sent.find((s) => s.type === "make")!.job;
    w.say({ type: "done", job, stone: {}, seconds: 2 });
    await made;
    m.release();
    expect(w.terminated).toBe(true);
    // the next warm starts a new worker
    await m.warm();
    expect(FakeWorker.all.length).toBe(2);
  });

  it("waits longer while a drawn stone's 3D view is open, and holds that stone (ADR 0026 s.3)", async () => {
    const m = await fresh();
    m.stay(true);
    const face = m.face({ family: "a", sheet: 102, index: 0 }, 3.5, "{}", true, () => {});
    await vi.waitFor(() => expect(FakeWorker.all.length).toBe(1));
    const w = FakeWorker.all[0]!;
    w.say({ type: "stage", stage: "ready", seconds: 1 });
    const sent = w.sent.find((s) => s.type === "face") as unknown as { job: number; offsetMm: number; trust: boolean };
    expect(sent.offsetMm).toBe(3.5);
    expect(sent.trust).toBe(true);
    expect(m.heldId).toBeNull();
    w.say({ type: "face-done", job: sent.job, face: { id: "a102-01", box: [0, 0, 1, 1] }, seconds: 4 });
    expect((await face).face.id).toBe("a102-01");
    expect(m.heldId).toBe("a102-01");
    // past the usual minute the maker is still there...
    vi.advanceTimersByTime(m.idleMs + 1);
    expect(w.terminated).toBe(false);
    // ...the 3D view closed: the usual minute again, and the held stone goes with the maker
    m.stay(false);
    vi.advanceTimersByTime(m.idleMs - 1);
    expect(w.terminated).toBe(false);
    vi.advanceTimersByTime(2);
    expect(w.terminated).toBe(true);
    expect(m.heldId).toBeNull();
  });

  it("ends in the end even with a 3D view left open; an empty maker after its usual minute", async () => {
    const m = await fresh();
    m.stay(true);
    // empty (warmed, no stone grown): the usual minute, 3D view or not (negative control)
    await m.warm();
    const w = FakeWorker.all[0]!;
    w.say({ type: "stage", stage: "ready", seconds: 1 });
    vi.advanceTimersByTime(m.idleMs + 1);
    expect(w.terminated).toBe(true);
    // holding a stone: the longer wait, then it ends too
    const face = m.face({ family: "a", sheet: 102, index: 0 }, 0, undefined, false, () => {});
    await vi.waitFor(() => expect(FakeWorker.all.length).toBe(2));
    const w2 = FakeWorker.all[1]!;
    w2.say({ type: "stage", stage: "ready", seconds: 1 });
    const job = w2.sent.find((x) => x.type === "face")!.job;
    w2.say({ type: "face-done", job, face: { id: "a102-01", box: null }, seconds: 4 });
    await face;
    vi.advanceTimersByTime(m.stayMs - 1);
    expect(w2.terminated).toBe(false);
    vi.advanceTimersByTime(2);
    expect(w2.terminated).toBe(true);
  });

  it("keeps its minute, from then, when the workbench is left (rest; ADR 0026 s.3)", async () => {
    const m = await fresh();
    const heard: (string | null)[] = [];
    const unhear = m.onHeld(() => heard.push(m.heldId));
    const made = m.make({ family: "a", sheet: 102, index: 0 }, () => {});
    await vi.waitFor(() => expect(FakeWorker.all.length).toBe(1));
    const w = FakeWorker.all[0]!;
    w.say({ type: "stage", stage: "ready", seconds: 1 });
    // left while the stone is made: rest() neither ends the maker nor starts its wait
    m.rest();
    vi.advanceTimersByTime(2 * m.idleMs);
    expect(w.terminated).toBe(false);
    w.say({ type: "done", job: w.sent.find((x) => x.type === "make")!.job, stone: { id: "a102-01" }, seconds: 2 });
    await made;
    expect(heard).toEqual(["a102-01"]);
    // the visitor looks at the stone for 50 s, then leaves the workbench: a whole minute more
    vi.advanceTimersByTime(50_000);
    m.rest();
    expect(w.terminated).toBe(false);
    expect(m.heldId).toBe("a102-01");
    vi.advanceTimersByTime(m.idleMs - 1);
    expect(w.terminated).toBe(false);
    expect(m.heldId).toBe("a102-01");
    // ...then it ends as ever, and the pages that asked hear the stone is no longer held
    vi.advanceTimersByTime(2);
    expect(w.terminated).toBe(true);
    expect(m.heldId).toBeNull();
    expect(heard).toEqual(["a102-01", null]);
    // negative controls: an ended maker is not started by rest(); one who stopped hearing hears no more
    m.rest();
    expect(FakeWorker.all.length).toBe(1);
    unhear();
    const again = m.make({ family: "a", sheet: 102, index: 1 }, () => {});
    await vi.waitFor(() => expect(FakeWorker.all.length).toBe(2));
    const w2 = FakeWorker.all[1]!;
    w2.say({ type: "stage", stage: "ready", seconds: 1 });
    w2.say({ type: "done", job: w2.sent.find((x) => x.type === "make")!.job, stone: { id: "a102-02" }, seconds: 2 });
    await again;
    expect(m.heldId).toBe("a102-02");
    expect(heard).toEqual(["a102-01", null]);
  });

  it("a 3D view of the held stone goes to the worker as any other (it grows nothing there)", async () => {
    const m = await fresh();
    const made = m.make({ family: "a", sheet: 102, index: 0 }, () => {});
    await vi.waitFor(() => expect(FakeWorker.all.length).toBe(1));
    const w = FakeWorker.all[0]!;
    w.say({ type: "stage", stage: "ready", seconds: 1 });
    w.say({ type: "done", job: w.sent.find((x) => x.type === "make")!.job, stone: { id: "a102-01" }, seconds: 2 });
    await made;
    m.rest();
    void m.volume({ family: "a", sheet: 102, index: 0 }, "{}", () => {}, async () => true).catch(() => {});
    await vi.waitFor(() => expect(w.sent.some((x) => x.type === "volume")).toBe(true));
    // the same worker (not a new one), still holding the stone; busy, it does not end
    expect(FakeWorker.all.length).toBe(1);
    expect(m.heldId).toBe("a102-01");
    vi.advanceTimersByTime(5 * m.idleMs);
    expect(w.terminated).toBe(false);
    m.cancel();
    expect(m.heldId).toBeNull();
  });

  it("forgets the held stone when a job fails", async () => {
    const m = await fresh();
    const made = m.make({ family: "a", sheet: 102, index: 0 }, () => {});
    await vi.waitFor(() => expect(FakeWorker.all.length).toBe(1));
    const w = FakeWorker.all[0]!;
    w.say({ type: "stage", stage: "ready", seconds: 1 });
    w.say({ type: "done", job: w.sent.find((x) => x.type === "make")!.job, stone: { id: "a102-01" }, seconds: 2 });
    await made;
    expect(m.heldId).toBe("a102-01");
    const face = m.face({ family: "a", sheet: 103, index: 0 }, 1, undefined, false, () => {});
    await vi.waitFor(() => expect(w.sent.some((x) => x.type === "face")).toBe(true));
    w.say({ type: "error", job: w.sent.find((x) => x.type === "face")!.job, message: "boom" });
    await expect(face).rejects.toThrow("boom");
    expect(m.heldId).toBeNull();
  });
});
