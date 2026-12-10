import { describe, expect, it } from "vitest";
import { EtaSmoother, MAKER_START_S, askFirst, briefly, estimate3d, estimateFace, friendly, roughly } from "../src/maker/progress";

describe("asking before a 3D build goes on", () => {
  it("does not ask on a short surprise (t101-02: said 42.7 s, 62 s left after 2 s)", () => {
    expect(askFirst(2, 62, 42.7)).toBe("go");
    expect(askFirst(2, 30, 42.7)).toBe("go");
  });
  it("still asks on a surprise with over 2 min left, and on any rest over 3 min (controls)", () => {
    expect(askFirst(3, 130, 60)).toBe("ask");
    expect(askFirst(3, 200, 300)).toBe("ask");
    expect(askFirst(3, 200, null)).toBe("ask");
  });
  it("goes on a long but expected build, and refuses past 20 min", () => {
    expect(askFirst(3, 150, 160)).toBe("go");
    expect(askFirst(3, 1300, 1300)).toBe("refuse");
  });
});

describe("stage names", () => {
  it("say what is happening in plain words", () => {
    expect(friendly("Branched inclusions")).toBe("Growing moss and plumes");
    expect(friendly("Banded wall (H1)")).toBe("Laying bands");
    expect(friendly("Wall lining")).toBe("Laying bands");
    expect(friendly("Settled layers")).toBe("Settling a level floor");
    expect(friendly("Sawing and polishing the face")).toBe("Sawing the stone");
    expect(friendly("cutting")).toBe("Sawing the stone");
  });
  it("never show jargon for a name they don't know", () => {
    expect(friendly("Liesegang precipitation (H2)")).toBe("Laying bands");
    expect(friendly("Something new (H9)")).toBe("Growing the stone");
  });
});

describe("time left", () => {
  it("waits for a second estimate, then counts down", () => {
    const e = new EtaSmoother();
    expect(e.update(60, 0)).toBeNull();
    expect(e.update(60, 1000)).toBeCloseTo(59.5, 1);
    expect(e.current(11_000)).toBeCloseTo(49.5, 1);
  });
  it("climbs by no more than half a second a second, however high the estimate", () => {
    const e = new EtaSmoother();
    e.update(20, 0);
    let shown = e.update(20, 1000)!;
    let last = 1000;
    for (let t = 2000; t <= 20_000; t += 250) {
      const next = e.update(500, t)!;
      expect(next - shown).toBeLessThanOrEqual((0.5 * (t - last)) / 1000 + 1e-9);
      [shown, last] = [next, t];
    }
    expect(shown).toBeLessThan(20 + 0.5 * 20);
  });
  it("never jumps up by more than two seconds, even after a quiet stretch", () => {
    const e = new EtaSmoother();
    e.update(30, 0);
    e.update(30, 1000);
    const before = e.current(16_000)!; // 15 s with no report: counted down
    const after = e.update(200, 16_000)!;
    expect(after - before).toBeLessThanOrEqual(2 + 1e-9);
  });
  it("is moved by time, not by how many reports arrive", () => {
    const burst = new EtaSmoother();
    burst.update(100, 0);
    burst.update(100, 1000);
    for (let k = 0; k < 50; k++) burst.update(10, 2000);
    const one = new EtaSmoother();
    one.update(100, 0);
    one.update(100, 1000);
    one.update(10, 2000);
    expect(burst.current(2000)).toBeCloseTo(one.current(2000)!, 5);
    expect(one.current(2000)).toBeGreaterThan(80);
  });
  it("ignores missing estimates", () => {
    const e = new EtaSmoother();
    e.update(30, 0);
    const b = e.update(30, 1000)!;
    expect(e.update(null, 1000)).toBeCloseTo(b, 5);
  });
});

describe("a drawn stone's 3D view", () => {
  it("forecasts its build from the times the stone was drawn in", () => {
    // a102-02 natively: recipe 4.11, build 4.23, face 5.5 s; slices took 116 s
    const est = estimate3d({ recipe_s: 4.11, build_s: 4.23, face_s: 5.5 })!;
    expect(est).toBeGreaterThan(116);
    expect(est).toBeLessThan(1.5 * (4.11 + 4.23 + 116 + 1));
  });
  it("has no forecast without the times", () => {
    expect(estimate3d(undefined)).toBeNull();
    expect(estimate3d({ recipe_s: 1, build_s: 2 })).toBeNull();
    expect(estimate3d({ recipe_s: 1, build_s: 2 }, true)).toBeNull();
  });
  it("forecasts a held stone's 3D view without its recipe and growth (ADR 0026 s.3)", () => {
    // a102-10 moss in the browser: recipe 5, growth 22, face 3 s
    const times = { recipe_s: 5, build_s: 22, face_s: 3 };
    const full = estimate3d(times)!;
    expect(estimate3d(times, true)).toBeCloseTo(full - 27);
    // negative control: not held (another stone, or the maker ended), the whole build
    expect(estimate3d(times, false)).toBeCloseTo(full);
  });
  it("counts what a stone grows once (its dendrites) once, not once per slice (ADR 0026 s.3a)", () => {
    // a108-06 in the browser: face 23.6 s, of which about 22.8 s grew its wall dendrite;
    // its 3D view from the held stone took 26.2 s (the old forecast: 544 s)
    const times = { recipe_s: 4.5, build_s: 5.5, face_s: 23.6, once_s: 22.8 };
    const held = estimate3d(times, true)!;
    expect(held).toBeGreaterThan(15);
    expect(held).toBeLessThan(1.5 * 26.2);
    // grown anew: the recipe, the growth and the dendrites once more
    expect(estimate3d(times, false)).toBeCloseTo(held + 4.5 + 5.5 + 22.8);
    // a face at the saw from the held stone: no dendrite is grown again
    expect(estimateFace(times, true, false, true)).toBeCloseTo(0.8);
    expect(estimateFace(times, false, true, true)).toBeCloseTo(5.5 + 23.6);
    // negative controls: without once_s nothing changes; a wrong once_s cannot turn a
    // forecast negative
    const plain = { recipe_s: 4.5, build_s: 5.5, face_s: 23.6 };
    expect(estimate3d(plain, true)).toBeCloseTo(23 * 23.6 + 2);
    expect(estimate3d({ ...plain, once_s: 99 }, true)).toBeCloseTo(2);
    expect(estimate3d({ ...plain, once_s: -5 }, true)).toBeCloseTo(23 * 23.6 + 2);
  });
  it("says waits loosely", () => {
    expect(roughly(20)).toBe("under a minute");
    expect(roughly(70)).toBe("about a minute");
    expect(roughly(250)).toBe("about 4 minutes");
  });
  it("forecasts a full preview at the saw from the stone's own times", () => {
    const times = { recipe_s: 10, build_s: 30, face_s: 4, sheen_s: 0.5 };
    // held: the face alone
    expect(estimateFace(times, true, false, true)).toBeCloseTo(4.5);
    // not held: the growth first; the recipe too unless the kept one is read; the start if ended
    expect(estimateFace(times, false, true, true)).toBeCloseTo(34.5);
    expect(estimateFace(times, false, false, true)).toBeCloseTo(44.5);
    expect(estimateFace(times, false, false, false)).toBeCloseTo(44.5 + MAKER_START_S);
    // negative controls: no times, no forecast (a held stone needs only its face's time)
    expect(estimateFace(undefined, true, false, true)).toBeNull();
    expect(estimateFace({ face_s: 4 }, false, true, true)).toBeNull();
    expect(estimateFace({ face_s: 4 }, true, true, true)).toBeCloseTo(4);
  });
  it("says short waits loosely", () => {
    expect(briefly(3)).toBe("a few seconds");
    expect(briefly(9)).toBe("about 10 seconds");
    expect(briefly(34)).toBe("about 30 seconds");
    expect(briefly(70)).toBe("about a minute");
  });
  it("names its new stages", () => {
    expect(friendly("Cutting it into slices")).toBe("Cutting it into slices");
    expect(friendly("Smoothing its outside")).toBe("Smoothing its outside");
    expect(friendly("cutting")).toBe("Sawing the stone");
  });
});