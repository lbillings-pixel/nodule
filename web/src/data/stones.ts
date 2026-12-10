// The cabinet's stones and the stones made here: one shape for both, and the plain
// words Nodule uses for them. Pure functions only (tested in tests/stones.test.ts).

/** A stone in the cabinet (built by app/prototype/tools/build_gallery.py). */
export interface GalleryStone {
  id: string;
  name: string;
  traits: string[];
  summary: string;
  type: string | null;
  size_mm: number;
  palette: string[];
  groups: string[];
  look: string;
  lit: string;
  w_mm: number;
  h_mm: number;
}

/** A stone made in this browser (src/maker/app_stone.py's answer). */
export interface MadeStone {
  id: string;
  summary: string;
  recipe_json?: string; // the phone library leaves it out (owner, 2026-12-08)
  png: string; // base64 PNG: the quick-preview face, exactly as the harness draws it
  cutout: string; // base64 PNG with the host made transparent, and the polished sheen
  library?: boolean; // from the phone library, drawn ahead of time (maker/library.ts)
  polish?: string; // base64 grey PNG over the cut-out: 255 polished, 128 matte (stones made before 2026-12-07 lack it)
  box: [number, number, number, number] | null;
  size_mm: number;
  mm_per_px: number;
  w_mm: number;
  h_mm: number;
  palette: string[];
  type: string | null;
  times: Record<string, number>;
  made_at?: number; // ms since 1970, set when kept
}

/** Which generator a stone comes from: a = agates, t = other stones, f = fragment stones. */
export type Family = "a" | "t" | "f";

export interface StoneAddress {
  family: Family;
  sheet: number; // the sheet's seed
  index: number; // from 0
}

const ID = /^([atf])(\d+)-(\d{1,2})$/;

/** "a102-05" -> sheet 102, index 4. */
export function parseId(id: string): StoneAddress | null {
  const m = ID.exec(id.trim().toLowerCase());
  if (!m) return null;
  const n = Number(m[3]);
  const sheet = Number(m[2]);
  if (n < 1 || n > 12 || !Number.isSafeInteger(sheet) || sheet > 2 ** 32 - 1) return null;
  return { family: m[1] as Family, sheet, index: n - 1 };
}

export function formatId(a: StoneAddress): string {
  return `${a.family}${a.sheet}-${String(a.index + 1).padStart(2, "0")}`;
}

/** The catalogue number shown on labels: "N° A102·05". */
export function catalogueNo(id: string, prefix = true): string {
  const a = parseId(id);
  if (!a) return id;
  const s = `${a.family.toUpperCase()}${a.sheet}·${String(a.index + 1).padStart(2, "0")}`;
  return prefix ? `N° ${s}` : s;
}

export const FAMILIES: Record<Family, { name: string; short: string; blurb: string }> = {
  a: {
    name: "Agate",
    short: "Agates",
    blurb: "Banded agates of every kind Nodule draws: fortification, waterline, thunder egg, moss, plume, geode.",
  },
  t: {
    name: "Chalcedony & jasper",
    short: "Chalcedony & jasper",
    blurb: "Carnelian and sard, plain chalcedony, and opaque or banded jasper.",
  },
  f: {
    name: "Breccia & puddingstone",
    short: "Breccia",
    blurb: "Stones of broken pieces: brecciated jasper in pale or gray-black cement, and puddingstone of jasper or flint pebbles.",
  },
};

/** A fresh stone address from random numbers in [0, 1) (crypto in the app). */
export function randomAddress(family: Family, u1: number, u2: number): StoneAddress {
  // sheets from 10 000 never meet the sheets the cabinet and the tests use; seven
  // digits at most keep a number easy to read out (about 120 million stones a family)
  const sheet = 10_000 + Math.floor(u1 * 9_990_000);
  return { family, sheet, index: Math.floor(u2 * 12) };
}

const OUTLINE: Record<string, string> = {
  vesicle: "Rounded cavity (vesicle)",
  prolate: "Almond-shaped cavity",
  pebble: "Pebble-shaped",
  irregular: "Lobed cavity",
  "thunder-egg (sinuous)": "Thunder egg, winding star",
  "thunder-egg (jagged)": "Thunder egg, jagged star",
  "thunder-egg": "Thunder egg",
};

// Names and traits as the cabinet gives them (app/prototype/tools/build_gallery.py's
// plain(), kept in step; the app respells them in US spelling at load, catalogue.ts):
// a name for a look, as collectors name them, never a claim
// about how the stone formed.
const SHAPE: Record<string, string> = {
  vesicle: "rounded",
  prolate: "almond-shaped",
  pebble: "pebble-shaped",
  irregular: "lobed",
  "thunder-egg (sinuous)": "thunder egg, winding star",
  "thunder-egg (jagged)": "thunder egg, jagged star",
};
const COLOUR: Record<string, string> = {
  neutral: "Gray-banded",
  iron: "Rust-banded",
  onyx: "Onyx",
  carnelian: "Carnelian",
  stained: "Stained",
};
const LEAD: [RegExp, string][] = [
  [/^thunder-egg/, "Thunder egg"],
  [/moss/, "Moss agate"],
  [/plumes/, "Plume agate"],
  [/^eyes/, "Eye agate"],
  [/^floor/, "Waterline agate"],
  [/^amethyst/, "Amethyst-hearted agate"],
  [/^smoky/, "Smoky-hearted agate"],
  [/^quartz-lined/, "Agate geode"],
  [/^quartz-filled/, "Quartz-hearted agate"],
  [/^tube/, "Tube agate"],
];
const TRAITS: [RegExp, string][] = [
  [/^quartz-lined/, "crystal-lined hollow"],
  [/^quartz-filled/, "quartz heart"],
  [/^amethyst/, "amethyst"],
  [/^smoky/, "smoky quartz"],
  [/^floor/, "level floor (waterline)"],
  [/moss/, "moss"],
  [/plumes/, "plumes"],
  [/^eyes/, "eyes"],
  [/^tube/, "escape tube"],
  [/cracks/, "crack traces"],
  [/^mottle/, "mottle"],
  [/needles|blades/, "early crystals"],
  [/^white rims/, "white rims"],
  [/^graded/, "graded center"],
  [/^crenulated/, "crenulated bands"],
  [/^lobed/, "lobed bands"],
  [/dust/, "dust"],
  // the paper features (ADR 0023, 2026-12-07): words only the new stones use
  [/^bands fading/, "bands fading out"],
  [/^flint pebbles/, "flint pebbles"],
  [/grey-black cement/, "gray-black cement"],
];
export const GROUPS: Record<string, (s: string, t: string | null) => boolean> = {
  fortification: (s, t) => t === null && !s.includes("floor") && !s.includes("thunder-egg"),
  waterline: (s) => s.includes("floor"),
  "thunder egg": (s) => s.includes("thunder-egg"),
  "crystal heart": (s) => s.includes("quartz-"),
  "moss & plumes": (s) => s.includes("moss") || s.includes("plumes"),
  "carnelian & sard": (_s, t) => t !== null && t.includes("carnelian"),
  jasper: (_s, t) => t !== null && t.includes("jasper"),
  // stones of broken pieces: brecciated jasper (a breccia) and puddingstone (a
  // conglomerate); the app's own drawer, where the gallery's had "puddingstone"
  "breccia & conglomerate": (_s, t) => t !== null && (t.includes("brecciated") || t.includes("puddingstone")),
  chalcedony: (_s, t) => t !== null && t.includes("chalcedony"),
};

/** US spelling for text the app shows (owner, before the first publish). The generator's recipe words
 * keep their own spelling ("grey cement", "yellow-ochre rind"): they are keys the app
 * parses (plain, describe, skinKind, rindLook), so only what is shown is respelled.
 * "Ochre" stays (owner's choice: it is also usual in American mineral writing). */
const US: [RegExp, string][] = [
  [/grey/gi, "gray"],
  [/colour/gi, "color"],
  [/centre/gi, "center"],
  [/metre/gi, "meter"],
  [/fibre/gi, "fiber"],
  [/lustre/gi, "luster"],
  [/sombre/gi, "somber"],
  [/mould/gi, "mold"],
  [/licence/gi, "license"],
  [/labelled/gi, "labeled"],
  [/cancelled/gi, "canceled"],
  [/haemat/gi, "hemat"],
  [/sulph/gi, "sulf"],
];
export function us(s: string): string {
  let out = s;
  for (const [re, to] of US) out = out.replace(re, (m) => (m[0] === m[0]!.toUpperCase() ? to[0]!.toUpperCase() + to.slice(1) : to));
  return out;
}

const cap = (s: string): string => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

/** A stone's name and up to four traits from its recipe summary (and type summary). */
export function plain(summary: string, typeSummary: string | null): { name: string; traits: string[] } {
  const words = summary.split(", ");
  let traits: string[] = [];
  for (const [re, n] of TRAITS) if (words.some((w) => re.test(w)) && !traits.includes(n)) traits.push(n);
  if (typeSummary !== null) {
    let name = typeSummary.split(",")[0] ?? typeSummary;
    name = ({ "sard carnelian": "sard", "grey plain chalcedony": "gray chalcedony" } as Record<string, string>)[name] ?? name;
    return { name: us(cap(name)), traits: traits.slice(0, 4).map(us) };
  }
  const lead = LEAD.find(([re]) => words.some((w) => re.test(w)))?.[1] ?? null;
  const colour = words.map((w) => COLOUR[w]).find((c) => c !== undefined) ?? "";
  let name: string;
  if (lead === null) name = `${colour} agate`.trim();
  else if (colour && colour !== "Gray-banded" && colour !== "Stained") name = `${colour} ${lead[0]!.toLowerCase()}${lead.slice(1)}`;
  else name = lead;
  const shape = SHAPE[words[0] ?? ""];
  traits = [...(shape ? [shape] : []), ...traits.filter((t) => !name.toLowerCase().includes((t.split(" ")[0] ?? "").slice(0, 4)))];
  return { name: us(cap(name)), traits: traits.slice(0, 4).map(us) };
}

export function groupsOf(summary: string, typeSummary: string | null): string[] {
  return Object.entries(GROUPS)
    .filter(([, f]) => f(summary, typeSummary))
    .map(([g]) => g);
}

/** Label rows for a stone page, in plain words. */
export function describe(summary: string, sizeMm: number, type: string | null = null, traits: string[] = []): [string, string][] {
  const w = summary.split(", ");
  const out: [string, string][] = [["Size", `${sizeMm.toFixed(0)} mm across`]];
  const outline = OUTLINE[w[0] ?? ""];
  // jasper and its kin reuse the agates' outlines, but they are not cavities
  // jaspers and puddingstones drawn prolate are plain ovals, not almonds (owner 2026-12-10;
  // nodule.variety.lumps.oval_solid); banded jasper keeps its almonds
  const oval = w[0] === "prolate" && /\b(jasper|puddingstone)\b/.test(type ?? "") && !/\bbanded jasper\b/.test(type ?? "");
  if (outline) out.push(["Outline", oval ? "Oval" : type ? outline.replace(/ cavity| \(vesicle\)/g, "") : outline]);
  const centre = w.find((x) => /^(solid|quartz-lined|quartz-filled)/.test(x));
  const unbanded = summary.includes("unbanded") || (type ?? "").includes("unbanded");
  if (centre && unbanded) out.push(["Center", "Solid, without bands"]);
  else if (centre)
    out.push([
      "Center",
      centre.startsWith("solid") ? "Banded to the middle" : centre.startsWith("quartz-lined") ? "Crystal-lined hollow" : "Filled with quartz",
    ]);
  const bands = w.find((x) => /^bands \d/.test(x));
  const fading = w.find((x) => x.startsWith("bands fading"));
  const flat = w.includes("flat bands");
  if (bands) {
    const mm = Number(bands.replace("bands ", "").replace(" mm", ""));
    const apart = Number.isFinite(mm) ? `about ${mm >= 1 ? mm.toFixed(1) : mm.toFixed(2)} mm apart` : bands;
    out.push(["Bands", `${apart}${flat ? ", flat" : ""}${fading ? ", fading out in places" : ""}`]);
  } else if (fading) out.push(["Bands", "fading out in places"]);
  // broken pieces: brecciated jasper and the two puddingstones (nodule.stonetype)
  const pieces = w.find((x) => / pieces \d+ mm$/.test(x));
  const pebbles = w.find((x) => x.startsWith("flint pebbles"));
  const cement = w.find((x) => x.endsWith(" cement"));
  const sand = w.find((x) => x.endsWith("sandy matrix"));
  if (pebbles) {
    const mm = /(\d+) mm/.exec(pebbles)?.[1];
    const tint = sand?.startsWith("yellowish") ? "yellowish sand" : "white sand";
    out.push(["Pieces", `Flint pebbles${mm ? ` about ${mm} mm` : ""} in ${tint}`]);
  } else if (pieces) {
    const [what = "", mm = ""] = pieces.split(" pieces ");
    out.push(["Pieces", `${what[0]?.toUpperCase() ?? ""}${what.slice(1)} pieces, about ${mm}`]);
  }
  if (cement) out.push(["Cement", `${cement[0]?.toUpperCase() ?? ""}${cement.slice(1)}`]);
  if (type) out.push(["Stone", type.split(",")[0] ?? type]);
  for (const row of out) row[1] = us(row[1]);
  // traits the rows above already say are not repeated
  const said = out.map(([, v]) => v.toLowerCase()).join(" ");
  const rest = traits.filter((t) => !said.includes(t) && !(t.includes("fading") && said.includes("fading")));
  if (rest.length) out.push(["Also", rest.join(", ")]);
  return out;
}

/** "1 min 05 s", "42 s". */
export function duration(s: number): string {
  if (!Number.isFinite(s) || s < 0) return "–";
  if (s < 60) return `${Math.round(s)} s`;
  const m = Math.floor(s / 60);
  return `${m} min ${String(Math.round(s - 60 * m)).padStart(2, "0")} s`;
}

/** The time left, said loosely: estimates from progress shares are rough. */
export function timeLeft(eta: number | null | undefined): string {
  if (eta === null || eta === undefined || !Number.isFinite(eta) || eta < 0) return "";
  if (eta < 8) return "almost there";
  if (eta < 50) return `about ${Math.max(10, Math.round(eta / 5) * 5)} s left`;
  if (eta < 90) return "about a minute left";
  if (eta < 150) return "a minute or two left";
  return `about ${Math.round(eta / 60)} min left`;
}

/** HTML-escape text for template strings. */
export function esc(s: unknown): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}
