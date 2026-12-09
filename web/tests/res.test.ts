import { describe, expect, it } from "vitest";
import { RES_CAP, RES_FLOOR_OF, RES_SLOW_MS, resStart, resStep } from "../src/gl/res";

describe("3D view resolution", () => {
  it("starts at the screen's resolution, at most the cap", () => {
    expect(resStart(1)).toBe(1);
    expect(resStart(2)).toBe(2);
    expect(resStart(3)).toBe(RES_CAP);
    expect(resStart(0)).toBe(1); // unknown
  });
  it("keeps its resolution while frames are quick", () => {
    expect(resStep(2, 3, 16.7)).toBe(2);
    expect(resStep(2, 3, RES_SLOW_MS)).toBe(2);
    expect(resStep(2, 3, Number.NaN)).toBe(2);
  });
  it("steps down while slow, and no lower than the old setting", () => {
    let r = resStart(3);
    const seen = [r];
    for (let i = 0; i < 10; i++) seen.push((r = resStep(r, 3, 80)));
    expect(seen[1]).toBeLessThan(seen[0]!);
    expect(r).toBeCloseTo(RES_FLOOR_OF(3), 9); // 1.275
    expect(seen.every((x, i) => i === 0 || x <= seen[i - 1]!)).toBe(true); // never back up
    expect(resStep(1, 1, 80)).toBeCloseTo(0.85, 9); // a desktop: its old 0.85
  });
});
