import { describe as group, expect, it } from "vitest";
import {
  catalogueNo, describe, duration, esc, formatId, groupsOf, parseId, plain, randomAddress, timeLeft, us, type GalleryStone,
} from "../src/data/stones";
import { overall } from "../src/maker/protocol";

group("stone numbers", () => {
  it("parse and format round trip", () => {
    for (const id of ["a102-05", "t0-01", "f3-12", "a4294967295-01"]) expect(formatId(parseId(id)!)).toBe(id);
  });
  it("accepts one-digit stones and any case", () => {
    expect(parseId("A102-5")).toEqual({ family: "a", sheet: 102, index: 4 });
  });
  it("rejects what is not a stone (negative control)", () => {
    for (const id of ["", "a102", "x1-01", "a1-00", "a1-13", "a-1-01", "a1.5-01", "a99999999999-01"]) expect(parseId(id)).toBeNull();
  });
  it("prints catalogue numbers", () => {
    expect(catalogueNo("a102-05")).toBe("N° A102·05");
    expect(catalogueNo("t2-6", false)).toBe("T2·06");
    expect(catalogueNo("not-an-id")).toBe("not-an-id");
  });
  it("draws random addresses past the cabinet's sheets", () => {
    for (const [u1, u2] of [[0, 0], [0.999999, 0.999999], [0.5, 0.5]] as const) {
      const a = randomAddress("t", u1, u2);
      expect(a.sheet).toBeGreaterThanOrEqual(10_000);
      expect(a.sheet).toBeLessThan(2 ** 32);
      expect(a.index).toBeGreaterThanOrEqual(0);
      expect(a.index).toBeLessThan(12);
      expect(parseId(formatId(a))).toEqual(a);
    }
  });
});

group("plain words", () => {
  // cases from the cabinet (app/prototype/tools/build_gallery.py's names)
  const cases: [string, string | null, string, string[]][] = [
    ["thunder-egg (sinuous), quartz-filled 0.11, iron, amethyst, milk 0.10, dust lines, bands 0.55 mm", null, "Rust-banded thunder egg", ["thunder egg, winding star", "quartz heart", "amethyst", "dust"]],
    ["pebble, solid, deep red carnelian, unbanded 0.05", "deep red carnelian, unbanded 0.05", "Deep red carnelian", []],
    ["vesicle, solid, stained, floor 0.42, crenulated, dust lines+blobs, black-brown sparse plumes, halo 0.8 mm, wrap 0.23, yellow-ochre rind 0.6 mm, bands 0.47 mm", null, "Plume agate", ["rounded", "level floor (waterline)", "crenulated bands", "dust"]],
    ["vesicle, quartz-filled 0.24, carnelian, milk 0.06, 6 cracks, brown-green rind 0.6 mm, bands 0.86 mm", null, "Carnelian quartz-hearted agate", ["rounded", "crack traces"]],
    ["prolate, solid, grey plain chalcedony, unbanded 0.01", "grey plain chalcedony, unbanded 0.01", "Gray chalcedony", []],
  ];
  it.each(cases)("%s", (summary, type, name, traits) => {
    expect(plain(summary, type)).toEqual({ name, traits });
  });
  it("names every cabinet stone as the cabinet does (when the local gallery is built)", () => {
    const found = import.meta.glob<GalleryStone[]>("../public/assets/stones.json", { eager: true, import: "default" });
    const stones = Object.values(found)[0] ?? [];
    if (Object.keys(found).length) expect(stones.length).toBeGreaterThan(10);
    for (const s of stones) {
      expect(plain(s.summary, s.type), s.id).toEqual({ name: us(s.name), traits: s.traits.map(us) });
      // as the gallery's, but with its "puddingstone" drawer widened to every stone of
      // broken pieces (brecciated jasper too)
      const pieces = (s.type ?? "").includes("brecciated") || (s.type ?? "").includes("puddingstone");
      const want = s.groups.filter((g) => g !== "puddingstone").concat(pieces ? ["breccia & conglomerate"] : []);
      expect([...groupsOf(s.summary, s.type)].sort(), s.id).toEqual(want.sort());
    }
  });
  it("describes a stone in rows", () => {
    const rows = describe("vesicle, quartz-lined 0.56, neutral, bands 0.64 mm", 35.7);
    expect(rows).toEqual([["Size", "36 mm across"], ["Outline", "Rounded cavity (vesicle)"], ["Center", "Crystal-lined hollow"], ["Bands", "about 0.64 mm apart"]]);
  });
  it("describes the paper features in plain words", () => {
    const jasper = describe("irregular, solid, red-white-grey banded jasper, wall bands, rough 0.16 mm, bands fading (39%), bands 2.97 mm", 40, "red-white-grey banded jasper, wall bands");
    expect(jasper).toContainEqual(["Bands", "about 3.0 mm apart, fading out in places"]);
    expect(jasper).toContainEqual(["Outline", "Lobed"]);
    const flint = describe("irregular, solid, flint puddingstone, unbanded 0.05, rough 0.16 mm, flint pebbles 12 mm, yellowish sandy matrix", 40, "flint puddingstone, unbanded 0.05");
    expect(flint).toContainEqual(["Pieces", "Flint pebbles about 12 mm in yellowish sand"]);
    const breccia = describe("prolate, solid, yellow-brown brecciated jasper, unbanded 0.01, angular pieces 9 mm, grey-black cement", 30, "yellow-brown brecciated jasper, unbanded 0.01");
    expect(breccia).toContainEqual(["Pieces", "Angular pieces, about 9 mm"]);
    expect(breccia).toContainEqual(["Cement", "Gray-black cement"]);
    expect(plain("irregular, solid, red-white-grey banded jasper, wall bands, bands fading (39%), bands 2.97 mm", "red-white-grey banded jasper, wall bands").traits).toContain("bands fading out");
  });
  it("shows US spelling, and parses the recipe's own words unchanged (owner, before the first publish)", () => {
    const summary = "prolate, solid, red brecciated jasper, unbanded 0.01, angular pieces 6 mm, grey-black cement";
    const type = "red brecciated jasper, unbanded 0.01";
    const rows = describe(summary, 30, type, plain(summary, type).traits);
    expect(rows).toContainEqual(["Cement", "Gray-black cement"]);
    expect(JSON.stringify(rows)).not.toMatch(/grey|centre|colour|ochre/i);
    expect(describe("vesicle, solid, graded 0.3, neutral, bands 0.5 mm", 20, null, ["graded center"]).find(([k]) => k === "Also")?.[1]).toBe("graded center");
    expect(plain("vesicle, solid, neutral, bands 0.5 mm", null).name).toBe("Gray-banded agate");
    expect(describe("prolate, solid, grey plain chalcedony, unbanded 0.01", 20, "grey plain chalcedony, unbanded 0.01")).toContainEqual(["Stone", "gray plain chalcedony"]);
    expect(us("Grey, yellow-ochre rind, centre, colours")).toBe("Gray, yellow-ochre rind, center, colors");
    // (control) the recipe words the app parses keep their spelling: these still match
    expect(plain("vesicle, solid, graded 0.3, neutral, bands 0.5 mm", null).traits).toContain("graded center");
    expect(plain(summary, type).traits).toContain("gray-black cement");
    expect(us("Gray agate, 2 mm")).toBe("Gray agate, 2 mm");
  });
  it("calls prolate jaspers and puddingstones ovals (owner 2026-12-10)", () => {
    const outline = (s: string, t: string) => describe(s, 50, t).find(([k]) => k === "Outline")?.[1];
    expect(outline("prolate, solid, red jasper, unbanded 0.00", "red jasper, unbanded 0.00")).toBe("Oval");
    expect(outline("prolate, solid, red puddingstone, unbanded 0.00", "red puddingstone, unbanded 0.00")).toBe("Oval");
    expect(outline("prolate, solid, yellow-brown brecciated jasper, unbanded 0.01", "yellow-brown brecciated jasper, unbanded 0.01")).toBe("Oval");
    // (controls) banded jasper and the chalcedony types keep their almonds; an agate its cavity
    expect(outline("prolate, solid, red-white banded jasper, flat bands", "red-white banded jasper, flat bands")).toBe("Almond-shaped");
    expect(outline("prolate, solid, grey plain chalcedony, unbanded 0.01", "grey plain chalcedony, unbanded 0.01")).toBe("Almond-shaped");
    expect(outline("prolate, quartz-lined 0.43, neutral, bands 0.6 mm", "")).toBe("Almond-shaped cavity");
  });
  it("escapes HTML", () => {
    expect(esc(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  });
  it("says the time left loosely", () => {
    expect(timeLeft(null)).toBe("");
    expect(timeLeft(3)).toBe("almost there");
    expect(timeLeft(23)).toBe("about 25 s left");
    expect(timeLeft(70)).toBe("about a minute left");
    expect(timeLeft(110)).toBe("a minute or two left");
    expect(timeLeft(200)).toBe("about 3 min left");
  });
  it("says durations plainly", () => {
    expect(duration(4.4)).toBe("4 s");
    expect(duration(65)).toBe("1 min 05 s");
    expect(duration(Number.NaN)).toBe("–");
  });
});

group("progress", () => {
  it("never steps back from boot to the stone and ends at 1", () => {
    const seq = [overall(null, null), overall("runtime", null), overall("packages", null), overall("source", null), overall("ready", 0), overall("ready", 0.5), overall("ready", 1)];
    for (let i = 1; i < seq.length; i++) expect(seq[i]!).toBeGreaterThanOrEqual(seq[i - 1]!);
    expect(seq.at(-1)).toBe(1);
    expect(overall("ready", 7)).toBe(1);
  });
});

group("a thunder egg's ball words (ADR 0027)", () => {
  const shells = ["brown", "red-brown", "pink-brown", "tan", "grey-brown", "cream", "green-brown"];
  const cases = shells.flatMap((s) => [`shell ${s}`, `shell ${s}, skin 2.2 mm`]);
  it.each(cases)("leave the name, traits and rows as without them: %s", (ball) => {
    const before = "thunder-egg (sinuous), solid, onyx, rough 0.05 mm, dust lines+blobs, tube 2.8 mm, bands 0.54 mm";
    const after = before.replace(", tube", `, ${ball}, tube`);
    expect(plain(after, null)).toEqual(plain(before, null));
    expect(describe(after, 58)).toEqual(describe(before, 58));
  });
  it("(control) a word the summary reads does change them", () => {
    const before = "thunder-egg (sinuous), solid, onyx, bands 0.54 mm";
    expect(plain(before.replace(", bands", ", tube 2.8 mm, bands"), null)).not.toEqual(plain(before, null));
  });
});
