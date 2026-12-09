import { beforeEach, describe, expect, it } from "vitest";
import { RES_CAP, RES_FLOOR_OF, RES_WINDOW, median, resetRes, resStart, resStep } from "../src/gl/res";

const frames = (ms: number, n = RES_WINDOW): number[] => Array.from({ length: n }, () => ms);

describe("3D view resolution", () => {
  beforeEach(() => resetRes());

  it("starts at the screen's resolution, at most the cap", () => {
    expect(resStart(1)).toBe(1);
    expect(resStart(2)).toBe(2);
    expect(resStart(3)).toBe(RES_CAP);
    expect(resStart(0)).toBe(1); // unknown
  });
  it("takes the middle frame time", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBe(0);
  });
  it("keeps its resolution while frames are quick, or held to 30 a second", () => {
    expect(resStep(2, 3, frames(16.7))).toBe(2);
    expect(resStep(2, 3, frames(33.4))).toBe(2); // a browser's 30-frame cap
    expect(resStep(2, 3, [])).toBe(2);
  });
  it("is not moved by one long frame (a first draw, a busy moment)", () => {
    expect(resStep(2, 3, [...frames(16.7, RES_WINDOW - 1), 600])).toBe(2);
    expect(resStart(3)).toBe(2);
  });
  it("steps down while slow, never back up, no lower than the old setting", () => {
    let r = resStart(3);
    const seen = [r];
    for (let i = 0; i < 10; i++) seen.push((r = resStep(r, 3, frames(80))));
    expect(seen[1]).toBeLessThan(seen[0]!);
    expect(r).toBeCloseTo(RES_FLOOR_OF(3), 9); // 1.275
    expect(seen.every((x, i) => i === 0 || x <= seen[i - 1]!)).toBe(true);
    expect(resStep(1, 1, frames(80))).toBeCloseTo(0.85, 9); // a desktop: its old 0.85
  });
  it("keeps a step-down for the rest of the visit (the next view starts there)", () => {
    const r = resStep(resStart(3), 3, frames(80));
    expect(resStart(3)).toBe(r);
    resetRes();
    expect(resStart(3)).toBe(RES_CAP);
  });
});
