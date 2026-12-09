// The 3D view's outside (catalogue.ts skinKind). Jaspers and puddingstones show their
// own colours, worn; carnelian, sard and plain chalcedony stones show theirs through a
// frosted skin. Negative controls: agates (carnelian-coloured ones too), a thunder egg
// and banded jasper (wall and flat bands) keep the illustrated rind.
import { describe, expect, it } from "vitest";
import { skinKind } from "../src/data/catalogue";

describe("skinKind", () => {
  it.each([
    ["irregular, solid, brown brecciated jasper, unbanded 0.02, angular pieces 6 mm, white cement"],
    ["prolate, solid, red puddingstone, unbanded 0.00, rough 0.06 mm, rounded and angular pieces 5 mm, grey cement"],
    ["irregular, solid, flint puddingstone, unbanded 0.05, rough 0.16 mm, flint pebbles 12 mm, yellowish sandy matrix"],
    ["prolate, solid, red jasper, unbanded 0.00, rough 0.06 mm"],
    ["irregular, solid, green jasper, unbanded 0.02, rough 0.17 mm"],
  ])("worn, its own stone outside: %s", (s) => expect(skinKind(s)).toBe("worn"));

  it.each([
    ["pebble, solid, orange carnelian, unbanded 0.02"],
    ["pebble, solid, sard carnelian, unbanded 0.02"],
    ["pebble, solid, pale yellow carnelian, faint bands, bands 0.16 mm"],
    ["pebble, solid, grey plain chalcedony, unbanded 0.01"],
    ["prolate, solid, grey plain chalcedony, unbanded 0.01"],
    ["vesicle, solid, red carnelian, unbanded 0.02"],
    ["vesicle, solid, deep red carnelian, agate-like bands, bands 0.4 mm"],
  ])("frosted, its own colour through the skin: %s", (s) => expect(skinKind(s)).toBe("frosted"));

  it.each([
    ["vesicle, solid, iron, crenulated, rough 0.17 mm, yellow-ochre rind 0.6 mm, bands 0.48 mm"],
    ["thunder-egg (sinuous), solid, onyx, rough 0.05 mm, dust lines+blobs, tube 2.8 mm, bands 0.54 mm"],
    ["prolate, quartz-lined 0.43, neutral, milk 0.79, graded 2.1 mm, crenulated, green moss C>0.2, sheath 0.7 mm"],
    ["irregular, solid, red-white-grey banded jasper, wall bands, rough 0.16 mm, bands fading (39%), bands 2.97 mm"],
    ["vesicle, solid, red-white banded jasper, flat bands, bands 1.2 mm"],
    ["vesicle, quartz-filled 0.24, carnelian, milk 0.06, 6 cracks, brown-green rind 0.6 mm, bands 0.86 mm"],
    ["irregular, quartz-filled 0.21, carnelian, milk 0.77, rough 0.09 mm, tube 4.2 mm, bands 0.49 mm"],
    ["vesicle, solid, carnelian, floor 0.32, bands 0.5 mm"],
    ["pebble, solid, neutral, bands 0.12 mm"],
  ])("(control) keeps the illustrated rind: %s", (s) => expect(skinKind(s)).toBe("rind"));
});

import { NEUTRAL_RIND, rindLook } from "../src/data/catalogue";

describe("rindLook", () => {
  const agate = "vesicle, solid, iron, crenulated, rough 0.17 mm, yellow-ochre rind 0.6 mm, bands 0.48 mm";
  it("is fixed by the stone's number", () => {
    expect(rindLook("a102-05", agate)).toEqual(rindLook("a102-05", agate));
    expect(rindLook("a102-05", agate)).not.toEqual(rindLook("a102-06", agate));
  });
  it("draws a window only where the recipe has one", () => {
    expect(rindLook("a103-01", "prolate, quartz-lined 0.43, echo rind 0.6 mm + window, tube 2.9 mm").window).toBe(1);
    // (control) the same number without a window in its recipe
    expect(rindLook("a103-01", "prolate, quartz-lined 0.43, echo rind 0.6 mm, tube 2.9 mm").window).toBe(0);
  });
  it("(control) leaves stones that show their own outside neutral", () => {
    expect(rindLook("f0-05", "vesicle, solid, flint puddingstone, unbanded 0.05")).toEqual(NEUTRAL_RIND);
  });
  it("gives about half the stones a patina, and spreads textures by the references' shares", () => {
    const looks = Array.from({ length: 3000 }, (_, i) => rindLook(`a${1000 + i}-01`, agate));
    const share = looks.filter((l) => l.patinaAmt > 0).length / looks.length;
    expect(share).toBeGreaterThan(0.45);
    expect(share).toBeLessThan(0.55);
    const of = (t: string) => looks.filter((l) => l.texture === t).length / looks.length;
    expect(of("granular")).toBeCloseTo(0.7, 1);
    expect(of("smooth")).toBeCloseTo(0.15, 1);
    expect(of("pitted")).toBeCloseTo(0.15, 1);
    for (const l of looks) {
      expect(l.scale).toBeGreaterThanOrEqual(0.8);
      expect(l.scale).toBeLessThanOrEqual(2.0);
      // heavy pits only on pitted crusts
      expect(l.pits >= 0.75).toBe(l.texture === "pitted");
    }
  });
  it("(control) keeps the earlier pits, scale and relief draws on thunder eggs and banded jasper", () => {
    for (const s of ["thunder-egg (sinuous), solid, onyx, bands 0.54 mm", "irregular, solid, red-white-grey banded jasper, wall bands, rough 0.16 mm"]) {
      const looks = Array.from({ length: 1000 }, (_, i) => rindLook(`a${1000 + i}-01`, s));
      expect(looks.every((l) => l.texture === null)).toBe(true);
      expect(new Set(looks.map((l) => l.pits))).toEqual(new Set([0.25, 0.45, 0.85]));
      expect(Math.min(...looks.map((l) => l.scale))).toBeLessThan(0.7);
      expect(Math.max(...looks.map((l) => l.scale))).toBeLessThanOrEqual(1.6);
    }
  });
});

describe("rindLook outside styles", () => {
  const many = (summary: string) => Array.from({ length: 3000 }, (_, i) => rindLook(`a${1000 + i}-01`, summary));
  const share = (looks: ReturnType<typeof many>, style: string) => looks.filter((l) => l.style === style).length / looks.length;
  it("keeps most nodules in their crust, and wears pebbles most", () => {
    const rim = many("vesicle, quartz-lined 0.43, neutral, green rind 0.6 mm");
    const shell = many("vesicle, quartz-lined 0.43, neutral, green rind shell 1.4 mm");
    const sediment = many("irregular, quartz-lined 0.56, neutral, tan rind 0.4 mm");
    const pebble = many("pebble, solid, neutral, bands 0.12 mm");
    expect(share(rim, "crust")).toBeCloseTo(0.7, 1);
    expect(share(rim, "mostly worn")).toBeCloseTo(0.14, 1);
    expect(share(shell, "crust")).toBeCloseTo(0.85, 1);
    expect(share(shell, "mostly worn")).toBe(0);
    expect(share(sediment, "crust")).toBeCloseTo(0.8, 1);
    expect(share(pebble, "mostly worn")).toBeCloseTo(0.6, 1);
  });
  it("draws a stone's texture from its number alone (control: not from its recipe's rind words)", () => {
    const a = rindLook("a102-05", "vesicle, solid, iron, yellow-ochre rind 0.6 mm");
    const b = rindLook("a102-05", "pebble, solid, iron, bands 0.12 mm");
    expect(a.texture).toBe(b.texture);
  });
  it("(control) keeps a crust on every thunder egg and banded jasper", () => {
    expect(share(many("thunder-egg (sinuous), solid, onyx, bands 0.54 mm"), "crust")).toBe(1);
    expect(share(many("irregular, solid, red-white-grey banded jasper, wall bands, rough 0.16 mm"), "crust")).toBe(1);
  });
  it("wears a stone through only off the crust style, and caps only partly worn ones", () => {
    for (const l of many("vesicle, quartz-lined 0.43, neutral, green rind 0.6 mm")) {
      expect(l.worn === 9).toBe(l.style === "crust");
      if (l.style !== "partly worn") expect(l.cap).toBe(0);
    }
  });
  it("takes an echo rind's colour from the stone's colour class, and keeps a named rind colour", () => {
    expect(rindLook("a1-01", "vesicle, quartz-lined 0.43, iron, echo rind 0.6 mm").crust).not.toBeNull();
    expect(rindLook("a1-01", "vesicle, quartz-lined 0.43, iron, echo rind 0.6 mm").crust).not.toEqual(
      rindLook("a1-01", "vesicle, quartz-lined 0.43, onyx, echo rind 0.6 mm").crust);
    // (control) a named rind colour is the recipe's: no crust colour drawn
    expect(rindLook("a1-01", "vesicle, quartz-lined 0.43, iron, green rind 0.6 mm").crust).toBeNull();
  });
  it("draws pits, scale, patina and seed whatever the style (checked against the earlier code once)", () => {
    const a = rindLook("a102-05", "vesicle, solid, iron, yellow-ochre rind 0.6 mm");
    const b = rindLook("a102-05", "pebble, solid, iron, bands 0.12 mm");
    expect([a.pits, a.scale, a.patinaAmt, a.seed]).toEqual([b.pits, b.scale, b.patinaAmt, b.seed]);
  });
});
