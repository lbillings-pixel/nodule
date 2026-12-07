import { describe, expect, it } from "vitest";
import { GLINT_FADE_S, glintStep, poseRate, type Pose } from "../src/gl/glint";

const rest: Pose = { yaw: 0.35, pitch: 0.4, dist: 2.2, cut: 0, open: 1 };
const dt = 1 / 60;

function run(level: number, rate: number, seconds: number, reduced = false): number {
  for (let t = 0; t < seconds; t += dt) level = glintStep(level, rate, dt, reduced);
  return level;
}

describe("window glint", () => {
  it("measures how fast the face turns", () => {
    expect(poseRate(rest, rest, dt)).toBe(0);
    expect(poseRate(rest, { ...rest, yaw: rest.yaw + 0.01 }, dt)).toBeCloseTo(0.6, 6);
    expect(poseRate(rest, { ...rest, open: 0.9 }, dt)).toBeGreaterThan(1);
    expect(poseRate(rest, { ...rest, yaw: 1 }, 0)).toBe(0); // the first frame
  });
  it("rises quickly while the stone is dragged or swung", () => {
    expect(run(0, 0.5, 0.2)).toBeGreaterThan(0.95); // a drag
    expect(run(0, 0.066, 0.3)).toBeGreaterThan(0.95); // the threshold's slow swing
  });
  it("fades out over about 0.6 s at rest", () => {
    expect(run(1, 0, GLINT_FADE_S * 0.5)).toBeGreaterThan(0.4);
    expect(run(1, 0, GLINT_FADE_S + 0.05)).toBe(0);
  });
  it("stays off at rest and with reduced motion (negative controls)", () => {
    expect(run(0, 0, 2)).toBe(0);
    expect(run(0, 0.5, 2, true)).toBe(0);
    expect(run(1, 0.5, dt, true)).toBe(0);
  });
});
