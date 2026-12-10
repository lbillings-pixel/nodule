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
    expect(of("granular")).toBeCloseTo(0.62, 1);
    expect(of("smooth")).toBeCloseTo(0.13, 1);
    expect(of("pitted")).toBeCloseTo(0.25, 1);
    for (const l of looks) {
      expect(l.scale).toBeGreaterThanOrEqual(0.8);
      expect(l.scale).toBeLessThanOrEqual(2.0);
      // heavy pits only on pitted crusts
      expect(l.pits >= 0.6).toBe(l.texture === "pitted");
    }
  });
  it("(control) keeps the earlier pits, scale and relief draws on thunder eggs and banded jasper", () => {
    for (const s of ["thunder-egg (sinuous), solid, onyx, bands 0.54 mm", "irregular, solid, red-white-grey banded jasper, wall bands, rough 0.16 mm"]) {
      const looks = Array.from({ length: 1000 }, (_, i) => rindLook(`a${1000 + i}-01`, s));
      expect(looks.every((l) => l.texture === null)).toBe(true);
      expect(new Set(looks.map((l) => l.pits))).toEqual(new Set([0.25, 0.45, 0.85]));
      expect(Math.min(...looks.map((l) => l.scale))).toBeLessThan(0.7);
      expect(Math.max(...looks.map((l) => l.scale))).toBeLessThanOrEqual(1.6);
      // and the earlier, neutral crust grain
      expect(looks.every((l) => l.grain.join() === "0.75,0,0,0")).toBe(true);
    }
  });
  it("gives about 1 in 7 drawn crusts one of the owner's photo colours, and never a named rind (control)", () => {
    const drawn = Array.from({ length: 4000 }, (_, i) => rindLook(`a${5000 + i}-01`, "vesicle, solid, neutral, bands 0.4 mm"));
    const own = (l: (typeof drawn)[number]) => !!l.crust && [96 / 255, 150 / 255, 73 / 255].some((r) => Math.abs(l.crust![0] - r) < 1e-9);
    expect(drawn.filter(own).length / drawn.length).toBeCloseTo(0.14, 1);
    const named = Array.from({ length: 1000 }, (_, i) => rindLook(`a${5000 + i}-01`, "vesicle, solid, neutral, green rind 0.6 mm"));
    expect(named.every((l) => l.crust === null)).toBe(true);
  });
  it("keeps the owner's worn cabinet stones worn", () => {
    const rim = "vesicle, quartz-lined 0.42, neutral, amethyst, echo rind 0.6 mm, bands 0.30 mm";
    for (const id of ["a102-04", "a103-02"]) expect(rindLook(id, rim).style).toBe("partly worn");
    expect(rindLook("a102-05", "vesicle, solid, iron, crenulated, rough 0.17 mm, yellow-ochre rind 0.6 mm, bands 0.48 mm").style).toBe("partly worn");
  });
  it("wears a thin stone with a centre only through its outer bands, in smaller patches (control: a round one)", () => {
    const thin = rindLook("a102-04", "prolate, quartz-filled 0.40, neutral, amethyst, brown rind 0.9 mm, bands 0.35 mm");
    const round = rindLook("a102-04", "vesicle, quartz-filled 0.40, neutral, amethyst, brown rind 0.9 mm, bands 0.35 mm");
    expect(thin.extra[0]).toBe(10);
    expect(round.extra[0]).toBe(21);
    expect(thin.worn).toBeCloseTo(round.worn + 0.12, 9);
  });
  it("chips small windows in about 1 in 5 stones, never thunder eggs or stones with a recipe window (controls)", () => {
    const n = (s: string) => Array.from({ length: 3000 }, (_, i) => rindLook(`a${1000 + i}-01`, s)).filter((l) => l.extra[1] > 0).length / 3000;
    expect(n(agate)).toBeCloseTo(0.2, 1);
    expect(n("thunder-egg (sinuous), solid, onyx, bands 0.54 mm")).toBe(0);
    expect(n("vesicle, solid, iron, echo rind 0.6 mm + window, bands 0.4 mm")).toBe(0);
  });
  it("varies the crust's grain by stone: rims on some, zones on about half, never rims on smooth crusts", () => {
    const looks = Array.from({ length: 3000 }, (_, i) => rindLook(`a${1000 + i}-01`, agate));
    const rims = looks.filter((l) => l.grain[2] > 0).length / looks.length;
    const zones = looks.filter((l) => l.grain[3] > 0).length / looks.length;
    expect(rims).toBeGreaterThan(0.2);
    expect(rims).toBeLessThan(0.35);
    expect(zones).toBeCloseTo(0.5, 1);
    // (control) a smooth crust has no pit rims
    expect(looks.filter((l) => l.texture === "smooth").every((l) => l.grain[2] === 0)).toBe(true);
    for (const l of looks) expect(l.grain[0]).toBeGreaterThan(0.75); // all grainier than the earlier crust
  });
});

import { beforeBall, skinOf } from "../src/data/catalogue";

describe("a thunder egg's outside (ADR 0027)", () => {
  const egg = "thunder-egg (sinuous), solid, onyx, rough 0.05 mm, dust lines+blobs";
  it("is its pale skin where it has one, else its shell colour (nodule.eggball)", () => {
    expect(skinOf(`${egg}, shell red-brown, skin 2.7 mm, bands 0.54 mm`).map((x) => Math.round(x * 255))).toEqual([182, 166, 142]);
    expect(skinOf(`${egg}, shell red-brown, bands 0.54 mm`).map((x) => Math.round(x * 255))).toEqual([128, 76, 60]);
    expect(skinOf(`${egg}, shell green-brown, tube 2.8 mm, bands 0.54 mm`).map((x) => Math.round(x * 255))).toEqual([112, 106, 82]);
  });
  it("(control) an egg drawn before its ball keeps the host's tint, and is the one redrawn", () => {
    expect(skinOf(`${egg}, bands 0.54 mm`).map((x) => Math.round(x * 255))).toEqual([150, 112, 98]);
    expect(beforeBall(`${egg}, bands 0.54 mm`)).toBe(true);
    expect(beforeBall(`${egg}, shell brown, bands 0.54 mm`)).toBe(false);
    expect(beforeBall("vesicle, solid, iron, red-brown rind 0.6 mm, bands 0.4 mm")).toBe(false);
  });
});

describe("rindLook outside styles", () => {
  const many = (summary: string) => Array.from({ length: 3000 }, (_, i) => rindLook(`a${1000 + i}-01`, summary));
  const share = (looks: ReturnType<typeof many>, style: string) => looks.filter((l) => l.style === style).length / looks.length;
  it("keeps most nodules in their crust (3 to 4 in 10 worn), and wears pebbles most", () => {
    const rim = many("vesicle, quartz-lined 0.43, neutral, green rind 0.6 mm");
    const shell = many("vesicle, quartz-lined 0.43, neutral, green rind shell 1.4 mm");
    const sediment = many("irregular, quartz-lined 0.56, neutral, tan rind 0.4 mm");
    const pebble = many("pebble, solid, neutral, bands 0.12 mm");
    expect(share(rim, "crust")).toBeCloseTo(0.65, 1);
    expect(share(rim, "mostly worn")).toBeCloseTo(0.15, 1);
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
  it("draws pits, scale, patina and seed whatever the style", () => {
    const a = rindLook("a102-05", "vesicle, solid, iron, yellow-ochre rind 0.6 mm");
    const b = rindLook("a102-05", "pebble, solid, iron, bands 0.12 mm");
    expect([a.pits, a.scale, a.patinaAmt, a.seed]).toEqual([b.pits, b.scale, b.patinaAmt, b.seed]);
  });
});
