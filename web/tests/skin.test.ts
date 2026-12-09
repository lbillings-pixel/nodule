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
  it("gives about half the stones a patina, and spreads pits and scale", () => {
    const looks = Array.from({ length: 2000 }, (_, i) => rindLook(`a${1000 + i}-01`, agate));
    const share = looks.filter((l) => l.patinaAmt > 0).length / looks.length;
    expect(share).toBeGreaterThan(0.45);
    expect(share).toBeLessThan(0.55);
    expect(new Set(looks.map((l) => l.pits)).size).toBe(3);
    expect(Math.min(...looks.map((l) => l.scale))).toBeGreaterThanOrEqual(0.6);
    expect(Math.max(...looks.map((l) => l.scale))).toBeLessThanOrEqual(1.6);
  });
});
