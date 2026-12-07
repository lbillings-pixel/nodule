import { describe, expect, it } from "vitest";
import { EtaSmoother, friendly } from "../src/maker/progress";

describe("stage names", () => {
  it("say what is happening in plain words", () => {
    expect(friendly("Branched inclusions")).toBe("Growing moss and plumes");
    expect(friendly("Banded wall (H1)")).toBe("Laying bands");
    expect(friendly("Wall lining")).toBe("Laying bands");
    expect(friendly("Settled layers")).toBe("Settling a level floor");
    expect(friendly("Sawing and polishing the face")).toBe("Sawing the stone");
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
    expect(e.update(60, 1000)).toBeCloseTo(59.3, 1);
    expect(e.current(11_000)).toBeCloseTo(49.3, 1);
  });
  it("rises only a little when an estimate jumps up", () => {
    const e = new EtaSmoother();
    e.update(20, 0);
    const a = e.update(20, 1000)!;
    const b = e.update(120, 2000)!;
    expect(b - a).toBeLessThanOrEqual(3);
  });
  it("follows a falling estimate part of the way, and ignores missing ones", () => {
    const e = new EtaSmoother();
    e.update(100, 0);
    e.update(100, 0);
    const b = e.update(10, 0)!;
    expect(b).toBeGreaterThan(10);
    expect(b).toBeLessThan(100);
    expect(e.update(null, 0)).toBeCloseTo(b, 5);
  });
});
