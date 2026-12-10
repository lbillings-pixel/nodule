// A drawn stone in 3D, sawn and opened like a book: a WebGL2 ray marcher over a
// colour volume (the stand-in preview colours, not the Monte Carlo render), with the
// physical render of the recipe's own cut on that one plane. Ported from the
// prototype (app/prototype/js/stone3d.js).

const VERT = `#version 300 es
in vec2 pos;
out vec2 uv;
void main() { uv = pos * 0.5 + 0.5; gl_Position = vec4(pos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 uv;
out vec4 outColor;

uniform sampler3D vol;      // rgb stand-in colour, a = inside
uniform sampler3D trans;    // r = translucency
uniform vec3 box;           // half extents, object units (largest = 0.5)
uniform vec3 dims;          // voxels per axis
uniform mat4 invView;       // camera to world
uniform vec2 aspect;        // x scale for uv, fov tan
uniform vec3 nrm;           // cut normal (object space, unit)
uniform float cutD;         // keep half A where dot(p, nrm) <= cutD
uniform float openA;        // book opening angle of half B (radians)
uniform vec3 hingeP;        // a point on the hinge line
uniform vec3 hingeA;        // hinge direction (unit)
uniform float light;        // 0 reflected light, 1 through light
uniform float time;
uniform vec3 rindTint;
uniform float skinStone;    // 1: no rind: the outside shows the stone itself (catalogue.ts skinKind)
uniform float frost;        // 1: through a frosted, water-worn skin (pebbles); 0: worn and unpolished
uniform vec3 skinGain;      // the stand-in colours' tone matched to the render's, for an own outside
uniform float weather;
uniform vec4 rindVar;       // a rind's own look (catalogue.ts rindLook): pits, texture scale, patina amount, window
uniform vec3 rindSeed;      // where on the noise its pattern sits (per stone)
uniform vec3 patina;        // the patina's colour (sRGB)
uniform vec4 rindStyle;     // worn-through threshold (9: none), cap, sparkle, relief (catalogue.ts rindLook)
uniform vec4 rindGrain;     // the crust's grain (catalogue.ts rindLook): coarse, fine, pit rims, zones (neutral 0.75, 0, 0, 0)
uniform vec4 rindExtra;     // how deep a worn patch may reach (voxels; neutral 21), small windows' amount (0 none) and threshold
uniform vec4 speck;         // specks of a second colour (sRGB) and their amount      // how worn that outside looks, 0..1 (effective)
uniform vec2 shift;       // screen offset of the stone
uniform sampler2D faceLook; // the Monte Carlo render of the recipe's own cut
uniform sampler2D faceLit;  // its backlit 3 mm slice
uniform vec4 faceMap;       // volume (x, y) to render (u, v)
uniform float faceMix;      // 1 when the saw sits on a cut that has a face picture
uniform float litOn;        // 1 when that picture has a backlit twin (a render)
uniform float sawGlow;      // the blade's line on the skin, while the stone is closed
uniform sampler2D facePolish; // its polish masks: 255 polished, 128 matte, 0 neither (white when absent)
uniform float pxH;          // the canvas's height in pixels

// rotate v about unit axis a by angle t (Rodrigues)
vec3 rot(vec3 v, vec3 a, float t) {
  float c = cos(t), s = sin(t);
  return v * c + cross(a, v) * s + a * dot(a, v) * (1.0 - c);
}

vec2 boxHit(vec3 ro, vec3 rd) {
  vec3 inv = 1.0 / rd;
  vec3 t0 = (-box - ro) * inv, t1 = (box - ro) * inv;
  vec3 tmin = min(t0, t1), tmax = max(t0, t1);
  return vec2(max(max(tmin.x, tmin.y), tmin.z), min(min(tmax.x, tmax.y), tmax.z));
}

vec3 tc(vec3 p) { return p / (2.0 * box) + 0.5; }
float occ(vec3 p) { return texture(vol, tc(p)).a; }

float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }

// March one half. side = -1 keeps dot(p,n) <= cutD (half A), +1 keeps the rest (B).
// Returns t of hit (or 1e9), kind: 1 = cut face, 2 = rind (outer surface).
// For the edges' anti-aliasing: edge is the most inside the ray came (the occupancy:
// 0.5 on the rind it hits, the face's own on a face hit, below 0.5 on a miss), nearP
// where a miss came closest and nearFace 1 when that was on the cut face's plane.
vec2 march(vec3 ro, vec3 rd, float side, out vec3 hitP, out float edge, out vec3 nearP, out float nearFace) {
  edge = 0.0; nearP = ro; nearFace = 0.0;
  vec2 tb = boxHit(ro, rd);
  if (tb.x > tb.y || tb.y < 0.0) return vec2(1e9, 0.0);
  float t = max(tb.x, 0.0);
  // the cut plane: where this ray enters the kept half-space
  float dn = dot(rd, nrm);
  float tp = (cutD - dot(ro, nrm)) / dn;
  bool entersAtPlane = (side < 0.0) ? (dn < 0.0) : (dn > 0.0);
  float tKeep0 = t, tKeep1 = tb.y;
  if (abs(dn) < 1e-6) {
    if (side * (dot(ro, nrm) - cutD) < 0.0) return vec2(1e9, 0.0);
  } else if (entersAtPlane) tKeep0 = max(t, tp); else tKeep1 = min(tb.y, tp);
  if (tKeep0 >= tKeep1) return vec2(1e9, 0.0);
  // the face first: a ray entering at the plane on solid ground hits the face there
  vec3 pp = ro + rd * tKeep0;
  if (entersAtPlane && tKeep0 > tb.x) {
    float o = occ(pp);
    edge = o; nearP = pp; nearFace = 1.0;
    if (o > 0.5) { hitP = pp; return vec2(tKeep0, 1.0); }
  }
  float stepL = 0.5 / max(dims.x, max(dims.y, dims.z));
  float prev = tKeep0;
  for (int i = 0; i < 1400; i++) {
    float tt = tKeep0 + float(i) * stepL;
    if (tt > tKeep1) break;
    vec3 p = ro + rd * tt;
    float o = occ(p);
    if (o > 0.5) {
      float a = prev, b = tt;
      for (int k = 0; k < 6; k++) { float m = 0.5 * (a + b); if (occ(ro + rd * m) > 0.5) b = m; else a = m; }
      hitP = ro + rd * b;
      edge = 0.5;
      return vec2(b, 2.0);
    }
    if (o > edge) { edge = o; nearP = p; nearFace = 0.0; }
    prev = tt;
  }
  return vec2(1e9, 0.0);
}

vec3 grad(vec3 p) {
  vec3 e = 2.5 / dims * 2.0 * box;
  return vec3(occ(p + vec3(e.x,0,0)) - occ(p - vec3(e.x,0,0)),
              occ(p + vec3(0,e.y,0)) - occ(p - vec3(0,e.y,0)),
              occ(p + vec3(0,0,e.z)) - occ(p - vec3(0,0,e.z)));
}

// How much of a pixel a ray that missed covers: its distance from the surface (the
// occupancy short of 0.5 over its gradient at the closest point, edge from march) over
// the pixel's size at t. No screen derivatives (undefined in branches; also slow to compile).
float cover(float edge, vec3 p, float t) {
  if (edge < 0.02) return 0.0;
  vec3 span = 5.0 / dims * 2.0 * box;
  float g = length(grad(p) / span);
  float d = (0.5 - edge) / max(g, 1e-3);
  float px = 2.0 * aspect.y * t / pxH;
  return clamp(1.0 - d / px, 0.0, 1.0);
}

vec3 srgb2lin(vec3 c) { return pow(c, vec3(2.2)); }
vec3 lin2srgb(vec3 c) { return pow(c, vec3(1.0 / 2.2)); }

// The studio a polished face mirrors (owner, 2026-12-07; the stills' sheen is
// nodule.polish): one large softbox, a flat panel in the plane z = STUDIO_Z, fixed in
// world space, so its reflection slides over the face as the view turns. (The small
// barred window that glinted while the face moved is gone: owner, 2026-12-09.) Panel
// coordinates are world x, y. All effective (placed and sized by eye so that the stone
// page's resting view shows the soft patch on the left face's upper left, as the stills
// do). The light it mirrors is in linear light with chalcedony's Fresnel (~0.045 at normal incidence) folded in;
// Schlick's factor F/F0 raises it toward grazing views.
const float STUDIO_Z = 3.0;
const vec2 SB_C = vec2(-2.0, -1.05);     // the softbox's middle
const vec2 SB_HALF = vec2(0.6, 0.4);     // its half sides
const vec2 SB_AXIS = vec2(0.8776, 0.4794); // its long side's direction (turned 0.5 rad)
const float SB_FEATHER = 0.6;            // its edge's fade
const float SB_PEAK = 0.20;              // light mirrored at its middle (polish.PEAK)
const float ROUGH_LIFT = 0.012;          // a matte face's even lift (polish.ROUGH_LIFT)
const float ROUGH_GLOW = 0.25;           // and its broad glow under the softbox (polish.ROUGH_GLOW)
const float F0 = 0.045;

float rbox(vec2 d, vec2 hs) { vec2 q = abs(d) - hs; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }

// The light a cut face at world point pw (normal nw, ray rd) mirrors from the studio:
// polished parts the softbox; matte parts a faint even lift and a broad glow; parts that
// are neither nothing.
vec3 studio(vec3 pw, vec3 rd, vec3 nw, float pol, float mat) {
  vec3 r = reflect(rd, nw);
  vec2 h = pw.xy + r.xy * ((STUDIO_Z - pw.z) / max(r.z, 1e-3));
  float front = step(1e-3, r.z); // the studio stands in front of the stone only
  vec2 d = h - SB_C;
  float o = rbox(vec2(dot(d, SB_AXIS), dot(d, vec2(-SB_AXIS.y, SB_AXIS.x))), SB_HALF);
  float box = pow(clamp(0.5 - o / SB_FEATHER, 0.0, 1.0), 1.5);
  float broad = clamp(0.5 - o / (3.0 * SB_FEATHER), 0.0, 1.0);
  float fr = 1.0 + (1.0 / F0 - 1.0) * pow(1.0 - max(dot(-rd, nw), 0.0), 5.0);
  float shine = pol * fr * (SB_PEAK * box) + mat * ROUGH_GLOW * SB_PEAK * broad;
  return vec3(front * shine + mat * ROUGH_LIFT);
}

// p, n: the face point and normal in the half's own frame, for the volume; pw, rw, nw:
// the point, the ray and the normal in world space (half B's turned by the opening),
// for the studio.
// t: the ray's length to p, for the renders' mip level (set here, not from screen
// derivatives, which are undefined in the branches that call this).
vec3 shadeFace(vec3 p, vec3 n, vec3 pw, vec3 rw, vec3 nw, float t) {
  vec3 c = srgb2lin(texture(vol, tc(p)).rgb);
  vec3 tcp = tc(p);
  vec2 ruv = vec2(tcp.x * faceMap.x + faceMap.y, tcp.y * faceMap.z + faceMap.w);
  // one pixel's footprint on the face (object units), in render texels
  float foot = 2.0 * aspect.y * t / pxH / max(abs(dot(rw, nw)), 0.25);
  vec2 ts = vec2(textureSize(faceLook, 0));
  float texels = foot * max(ts.x * abs(faceMap.x) / (2.0 * box.x), ts.y * abs(faceMap.z) / (2.0 * box.y));
  float lod = log2(max(texels, 1.0));
  vec3 rLook = srgb2lin(textureLod(faceLook, ruv, lod).rgb);
  vec3 rLit = srgb2lin(textureLod(faceLit, ruv, lod).rgb);
  float tr = texture(trans, tc(p)).r;
  vec3 L = normalize(vec3(-0.4, 0.8, 0.6));
  vec3 refl = c * (0.82 + 0.18 * max(dot(n, L), 0.0));
  // through light (effective look, not the physical backlit render):
  // translucent bands glow, opaque ones go dark
  vec3 glow = c * (0.08 + 2.4 * tr * tr) * vec3(1.06, 1.0, 0.92);
  refl = mix(refl, rLook, faceMix);
  glow = mix(glow, rLit, faceMix * litOn);
  // the polish masks hold for the recipe's own cut only; elsewhere the volume has no
  // phases, so the whole inside is taken as polished (a limit: a breccia's cement or a
  // puddingstone's sand shines when the saw is off the recipe's cut)
  float m = texture(facePolish, ruv).r;
  float pol = mix(1.0, clamp(2.0 * m - 1.0, 0.0, 1.0), faceMix);
  float mat = faceMix * clamp(1.0 - abs(2.0 * m - 1.0), 0.0, 1.0);
  refl += studio(pw, rw, nw, pol, mat);
  return mix(refl, glow, light);
}

vec3 shadeRind(vec3 p, vec3 rd) {
  vec3 g = grad(p);
  vec3 n = -normalize(g + 1e-6);
  vec3 q = p * rindVar.y + rindSeed; // the rind's texture scale and its own place on the noise
  float bump = fbm(q * 38.0);
  vec3 n0 = n; // the smooth outward normal, before the crust's relief
  n = normalize(n + rindStyle.w * (vec3(fbm(q * 41.0 + 3.1), fbm(q * 43.0 + 7.7), fbm(q * 39.0 + 1.3)) - 0.5));
  // a weathered skin: the rind's tint, mottled and pitted; no band colour shows through
  float pn = fbm(q * 90.0 + 11.0);
  float pits = smoothstep(0.62, 0.78, pn);
  float stain = fbm(p * 7.0 + rindSeed + 5.0);
  vec3 tint = srgb2lin(rindTint);
  // the crust's grain, after the owner's own photos (lessons only): a strong light and
  // dark grain at two scales (the bump's and the pit noise's), pale rims round the pits,
  // and zones where the stain noise makes one part of a stone rougher than another. No
  // noise of its own. Neutral (0.75, 0, 0, 0) gives the earlier crust. Effective, by eye.
  float zone = 1.0 + rindGrain.w * (2.0 * smoothstep(0.35, 0.65, stain) - 1.0);
  // a pale ring inside the larger pits, round a dark centre (the pits' high tail: small,
  // roundish blobs); zones only soften pits, never deepen them
  float ring = smoothstep(0.66, 0.7, pn) * (1.0 - smoothstep(0.72, 0.76, pn));
  float fine = vnoise(q * 500.0 + 2.7); // the finest grain: one octave (an fbm of its own cost 0.7 s of compile)
  vec3 c = tint * max(0.925 + rindGrain.x * zone * (bump - 0.5), 0.2) * (1.0 + rindGrain.y * zone * (fine - 0.5))
    * mix(vec3(1.0), vec3(1.12, 0.96, 0.82), stain) * (1.0 - rindVar.x * min(zone, 1.0) * pits * (1.0 - rindGrain.z * ring)) * (1.0 + rindGrain.z * ring);
  // a patina in patches (a dark varnish, a pale crust or rust), from the stain's own
  // noise: no noise of its own (each costs compile time). Effective, by eye.
  c = mix(c, srgb2lin(patina) * (0.7 + 0.6 * bump), rindVar.z * smoothstep(0.35, 0.6, stain));
  // specks of a second colour (green-grey, white, rust) in the pit noise's low tail
  c = mix(c, srgb2lin(speck.rgb) * (0.8 + 0.4 * bump), speck.a * smoothstep(0.3, 0.24, pn));
  // no husk (skinStone 1): the stone's own colours (the volume's stand-ins, two voxels
  // in, clear of the surface's blend), unpolished: a little paler and duller where
  // worn, finely pitted. An illustration; strength weather (effective). Blended, not
  // branched: a branch here cost 1.5 s of shader compile on a cold first load.
  vec3 vox = 2.0 * box / dims;
  vec3 s = srgb2lin(texture(vol, tc(p + normalize(g + 1e-6) * 2.0 * vox)).rgb) * skinGain;
  float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
  vec3 worn = mix(s, vec3(lum), 0.3) * 0.85 + 0.06 * vec3(0.95, 0.9, 0.84);
  vec3 own = mix(s, worn, weather) * (1.0 + 0.3 * weather * (bump - 0.5)) * (1.0 - 0.35 * weather * pits);
  // frosted (a water-worn pebble of translucent stone): its colour under a thin veil,
  // fine-grained, hardly pitted (effective, by eye). Translucent: the colour seen is the
  // body's, from deeper in, not the paler rim's.
  vec3 gin = normalize(g + 1e-6) * vox;
  // worn through (rindStyle.x below 9): where the stain noise, leaning to one side by
  // the cap, passes the threshold, the rind is gone and the agate's own bands show,
  // ground deeper the further from the rind's edge (so they run as contours parallel to
  // it, as on a water-worn stone), with a soft sheen, pocked; a darker line at the
  // rind's edge. Such a stone's one deep sample is taken there instead of mid-depth (a
  // second fetch cost 0.5 s of shader compile); no noise of its own. Effective, by eye
  // (reference photos).
  vec3 capDir = normalize(sin(rindSeed * 1.7) + 1e-3);
  float lean = stain + rindStyle.y * dot(n0, capDir) - rindStyle.x; // above 0: worn through
  float wear = smoothstep(-0.025, 0.025, lean);
  // a stone with a centre is ground only to its outer bands (rindExtra.x, the owner's
  // word: a centre seldom shows on an unpolished stone)
  float ground = min(3.0 + 4.0 * bump + 14.0 * clamp(lean * 7.0, 0.0, 1.0), rindExtra.x); // deeper reached the quartz centres (dark stand-ins)
  vec4 dt = texture(vol, tc(p + gin * mix(min(12.0, rindExtra.x), ground, step(rindStyle.x, 8.0))));
  vec3 deep = srgb2lin(dt.rgb) * skinGain; // one sample, mid-depth (or ground)
  vec3 veil = mix(deep, vec3(dot(deep, vec3(0.2126, 0.7152, 0.0722))), 0.1) + 0.012 * vec3(0.96, 0.94, 0.9); // in linear light: a little lifts dark reds a lot
  vec3 frosted = veil * (1.0 + 0.12 * (bump - 0.5)); // reuses the bump: an fbm of its own cost 0.7 s of shader compile
  own = mix(own, frosted, frost);
  // a window: where the recipe has one, the rind is worn through in patches and the
  // stone's own colour shows, frosted and darker (translucent: light goes in), in
  // patches from the stain's noise again
  c = mix(c, frosted * 0.6, rindVar.w * smoothstep(0.58, 0.62, stain));
  // small windows (chips): on some stones the crust is chipped in a few small spots, the
  // stone's own colour showing, frosted, under a pale broken edge; from the bump's high
  // tail where the stain is high (no noise of its own). Effective, by eye (the owner's
  // own photos, lessons only).
  float chipAt = rindExtra.y * smoothstep(0.56, 0.6, stain);
  float chip = chipAt * smoothstep(rindExtra.z, rindExtra.z + 0.015, bump);
  float chipEdge = chipAt * smoothstep(rindExtra.z - 0.06, rindExtra.z - 0.01, bump) * (1.0 - chip);
  c = mix(c * (1.0 + 0.6 * chipEdge), frosted * 0.55, chip);
  // the worn face: where the ground sample reaches a hollow centre, the outer layer shows
  vec3 band = mix(s, deep, smoothstep(0.3, 0.7, dt.a));
  vec3 worn2 = band * (1.0 + 0.15 * (bump - 0.5)) * (1.0 - 0.3 * pits);
  c = mix(c, worn2, wear) * (1.0 - 0.9 * wear * (1.0 - wear));
  c = mix(c, own, skinStone);
  float bare = max(skinStone, max(wear, chip));
  float amb = mix(0.12, 0.3, bare), dfk = mix(0.95, 0.75, bare);
  vec3 L = normalize(vec3(-0.4, 0.8, 0.6));
  float dif = max(dot(n, L), 0.0);
  float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
  vec3 col = c * (amb + dfk * dif) + rim * 0.06 * vec3(1.0, 0.92, 0.8);
  // a soft sheen where worn through; glints on a crystalline crust
  float spec = max(dot(reflect(rd, n), L), 0.0);
  float s16 = spec * spec; s16 *= s16; s16 *= s16; s16 *= s16; // spec^16 without pow
  col += wear * (1.0 - skinStone) * 0.08 * s16 * vec3(1.0, 0.97, 0.92);
  col += rindStyle.z * (1.0 - wear) * 1.5 * (s16 * s16 * s16 * s16) * smoothstep(0.6, 0.75, bump) * vec3(1.0, 0.98, 0.94);
  col *= mix(1.0, 0.22, light);
  // the kerf: a thin line of lamp light where the blade meets the skin
  float k = abs(dot(p, nrm) - cutD);
  col += sawGlow * vec3(0.94, 0.62, 0.25) * (exp(-k / 0.0035) * 1.6 + exp(-k / 0.02) * 0.12);
  return col;
}

void main() {
  vec2 q = ((uv * 2.0 - 1.0) * vec2(aspect.x, 1.0) - shift) * aspect.y;
  vec3 ro = (invView * vec4(0, 0, 0, 1)).xyz;
  vec3 rd = normalize((invView * vec4(q, -1.0, 0.0)).xyz);

  // half A in place
  vec3 pA, nA; float eA, fA;
  vec2 hA = march(ro, rd, -1.0, pA, eA, nA, fA);
  // half B: the ray in B's own frame (undo the opening rotation)
  vec3 roB = rot(ro - hingeP, hingeA, -openA) + hingeP;
  vec3 rdB = rot(rd, hingeA, -openA);
  vec3 pB, nB; float eB, fB;
  vec2 hB = march(roB, rdB, 1.0, pB, eB, nB, fB);

  // The edges' anti-aliasing (the canvas is drawn below the screen's resolution, so a
  // hard hit-or-miss edge shows as steps): a ray that misses a half within a pixel of
  // it covers part of the pixel, by its distance from the surface over the pixel's
  // size there, and takes the colour of the point it passed closest.
  bool hitA = hA.x < 1e8, hitB = hB.x < 1e8;
  float tA = hitA ? hA.x : dot(nA - ro, rd), tB = hitB ? hB.x : dot(nB - roB, rdB);
  float aA = hitA ? 1.0 : cover(eA, nA, tA);
  float aB = hitB ? 1.0 : cover(eB, nB, tB);
  vec3 qA = hitA ? pA : nA, qB = hitB ? pB : nB;
  bool faceA = hitA ? hA.y == 1.0 : fA > 0.5;
  bool faceB = hitB ? hB.y == 1.0 : fB > 0.5;

  // the nearer half over the farther
  bool aFirst = tA <= tB;
  vec3 cA = vec3(0.0), cB = vec3(0.0);
  if (aA > 0.0 && (aFirst || aB < 1.0)) cA = faceA ? shadeFace(qA, nrm, qA, rd, nrm, tA) : shadeRind(qA, rd);
  if (aB > 0.0 && (!aFirst || aA < 1.0)) {
    if (faceB) {
      // half B's face in world space: turned back by the opening
      vec3 nw = rot(-nrm, hingeA, openA);
      vec3 pw = rot(qB - hingeP, hingeA, openA) + hingeP;
      cB = shadeFace(qB, -nrm, pw, rd, nw, tB);
    } else cB = shadeRind(qB, rdB);
  }
  float a1 = aFirst ? aA : aB, a2 = (aFirst ? aB : aA) * (1.0 - a1);
  vec3 col = (aFirst ? cA : cB) * a1 + (aFirst ? cB : cA) * a2;
  float alpha = a1 + a2;
  outColor = vec4(lin2srgb(alpha > 0.0 ? col / alpha : col), alpha);
}`;

import { resStart, resStep, RES_SETTLE, RES_WINDOW } from "./res";
import { NEUTRAL_RIND, type RindLook, type Skin } from "../data/catalogue";

type Vec3 = [number, number, number];

export interface VolumeMeta {
  dims: [number, number, number];
  voxel_mm: number;
  cut_index: number;
  face_map?: [number, number, number, number];
  summary: string;
}

export interface Volume {
  meta: VolumeMeta;
  rgba: Uint8Array;
  t: Uint8Array;
  faces: { look: HTMLImageElement; lit: HTMLImageElement; polish: HTMLImageElement | null } | null;
}

/** A face picture for the cut where the saw stands `atMm` from the recipe's own cut
 * (along its normal): the cabinet's render of the recipe's cut (with its backlit twin),
 * or a drawn stone's quick preview, its own or one drawn at the saw (ADR 0026 s.3; no
 * backlit twin). All of a stone's pictures share the volume's face_map. */
export interface SawFace {
  atMm: number;
  look: HTMLImageElement;
  lit: HTMLImageElement | null;
  polish: HTMLImageElement | null;
}

export interface ViewOptions {
  yaw?: number;
  pitch?: number;
  dist?: number;
  spin?: boolean;
  rindTint?: Vec3;
  /** the outside: illustrated rind, or the stone's own colours (catalogue.ts skinKind) */
  skin?: Skin;
  /** a rind's own look (catalogue.ts rindLook); neutral by default */
  rind?: RindLook;
  scale?: number;
  shift?: [number, number];
}

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
  return s;
}

const normalize = (v: Vec3): Vec3 => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

async function unzip(url: string): Promise<ArrayBuffer> {
  const r = await fetch(url);
  if (!r.ok || !r.body) throw new Error(`${url}: ${r.status}`);
  return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });

let gl2: boolean | null = null;
/** Whether this browser can draw the 3D view (WebGL2; some turn it off or block it). */
export function canDraw3d(): boolean {
  if (gl2 === null) {
    try {
      const g = document.createElement("canvas").getContext("webgl2");
      gl2 = Boolean(g);
      g?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      gl2 = false;
    }
  }
  return gl2;
}

/** A stone's volume: `${base}.json`, `.rgba.gz`, `.t.gz` and its rendered faces. */
/** Per channel, the render's mean colour over the stand-in colours' mean, both in linear
 * light, sampled together at the cut slice's solid voxels (through face_map, as the
 * shader maps them). An own outside (skinKind "worn" or "frosted") is drawn in the
 * stand-in colours times this, so it carries the render's tone (the stand-ins run off
 * it, e.g. a pale grey-pink for an orange carnelian). 1 without a render. Effective. */
export function toneGain(v: Volume): Vec3 {
  const fm = v.meta.face_map;
  const img = v.faces?.look;
  if (!fm || !img || !img.naturalWidth) return [1, 1, 1];
  const W = 256, H = Math.max(1, Math.round((256 * img.naturalHeight) / img.naturalWidth));
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  if (!cx) return [1, 1, 1];
  cx.drawImage(img, 0, 0, W, H);
  const px = cx.getImageData(0, 0, W, H).data;
  const lin = (c: number): number => (c / 255) ** 2.2;
  const [nx, ny] = v.meta.dims;
  const z = v.meta.cut_index;
  const a = [0, 0, 0], b = [0, 0, 0];
  for (let y = 0; y < ny; y += 2)
    for (let x = 0; x < nx; x += 2) {
      const i = ((z * ny + y) * nx + x) * 4;
      if (v.rgba[i + 3]! < 128) continue;
      const u = ((x + 0.5) / nx) * fm[0] + fm[1], t = ((y + 0.5) / ny) * fm[2] + fm[3];
      if (u < 0 || u > 1 || t < 0 || t > 1) continue;
      const j = (Math.min(H - 1, Math.floor((1 - t) * H)) * W + Math.min(W - 1, Math.floor(u * W))) * 4;
      for (let k = 0; k < 3; k++) {
        a[k]! += lin(px[j + k]!);
        b[k]! += lin(v.rgba[i + k]!);
      }
    }
  return [0, 1, 2].map((k) => (b[k]! > 0 ? Math.min(3, Math.max(0.33, a[k]! / b[k]!)) : 1)) as Vec3;
}

export async function loadVolume(base: string): Promise<Volume> {
  const r = await fetch(`${base}.json`);
  if (!r.ok) throw new Error(`${base}.json: ${r.status}`);
  const meta = (await r.json()) as VolumeMeta;
  const [rgba, t] = await Promise.all([unzip(`${base}.rgba.gz`), unzip(`${base}.t.gz`)]);
  let faces: Volume["faces"] = null;
  if (meta.face_map) {
    try {
      const [look, lit] = await Promise.all([loadImage(`${base}-face-look.webp`), loadImage(`${base}-face-lit.webp`)]);
      // the polish masks (volumes built before 2026-12-07 have none: the face is then
      // taken as polished throughout)
      const polish = await loadImage(`${base}-face-polish.webp`).catch(() => null);
      faces = { look, lit, polish };
    } catch {
      faces = null;
    }
  }
  return { meta, rgba: new Uint8Array(rgba), t: new Uint8Array(t), faces };
}

const UNIFORMS = ["vol", "trans", "box", "dims", "invView", "aspect", "nrm", "cutD", "openA", "hingeP", "hingeA", "light", "time",
  "rindTint", "skinStone", "frost", "skinGain", "rindVar", "rindSeed", "patina", "rindStyle", "rindGrain", "rindExtra", "speck", "weather", "shift", "faceLook", "faceLit", "faceMap", "faceMix", "litOn", "sawGlow", "facePolish", "pxH"] as const;
type Uniform = (typeof UNIFORMS)[number];

export class StoneView {
  readonly canvas: HTMLCanvasElement;
  readonly box: Vec3;
  readonly dims: Vec3;
  readonly meta: VolumeMeta;
  yaw: number;
  pitch: number;
  dist: number;
  cut = 0; // offset of the cut plane from the recipe's cut, object units
  open = 0; // 0 closed .. 1 opened flat
  openTarget = 0;
  light = 0;
  lightTarget = 0;
  spin: boolean;
  rindTint: Vec3;
  skin: Skin;
  rind: RindLook;
  /** how worn an own-skin outside looks, 0..1 (effective; chosen by eye) */
  weather = 0.5;
  scale: number;
  shift: [number, number];
  touched = false;
  faceMix = 0;
  sawOn = 1;
  /** Canvas pixels per CSS pixel (res.ts): steps down while frames are slow. */
  res = resStart(window.devicePixelRatio || 1);
  onframe: ((v: StoneView) => void) | null = null;
  private gl: WebGL2RenderingContext;
  private u = {} as Record<Uniform, WebGLUniformLocation | null>;
  private cut0: number;
  private faceMap: number[];
  private sawFaces: SawFace[] = [];
  private faceNow: SawFace | null = null; // the one in the textures
  private faceTex: (WebGLTexture | null)[] = [];
  private rgba: Uint8Array; // the volume's voxels (its own array, not a copy)
  private sawSet: [number, number] = [0, 0]; // setCut's last: the cut it set, and its mm
  private running = true;
  /** drawing stopped: paused by the page, or the canvas is off screen (audit item 12) */
  private asleep = false;
  private onScreen = true;
  private held = false;
  private last: number | null = null;
  private frames: number[] = []; // frame times measured for res
  private settle = RES_SETTLE; // frames still to skip (after a start or a resize)
  private t0 = performance.now();
  private off: (() => void)[] = [];

  constructor(canvas: HTMLCanvasElement, volume: Volume, opts: ViewOptions = {}) {
    this.canvas = canvas;
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: false, antialias: false, alpha: true });
    if (!gl) throw new Error("WebGL2 unavailable");
    this.gl = gl;
    this.rgba = volume.rgba;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const n of UNIFORMS) this.u[n] = gl.getUniformLocation(prog, n);

    const [nx, ny, nz] = volume.meta.dims;
    const m = Math.max(nx, ny, nz);
    this.box = [nx / m / 2, ny / m / 2, nz / m / 2];
    this.dims = [nx, ny, nz];
    this.meta = volume.meta;
    this.tex(0, gl.RGBA8, gl.RGBA, volume.rgba, nx, ny, nz);
    this.tex(1, gl.R8, gl.RED, volume.t, nx, ny, nz);
    gl.uniform1i(this.u.vol, 0);
    gl.uniform1i(this.u.trans, 1);
    gl.uniform1i(this.u.faceLook, 2);
    gl.uniform1i(this.u.faceLit, 3);
    this.faceMap = volume.meta.face_map ? [...volume.meta.face_map] : [1, 0, 1, 0];
    gl.uniform1i(this.u.facePolish, 4);
    if (volume.faces) this.sawFaces.push({ atMm: 0, ...volume.faces });
    this.useFace(this.sawFaces[0] ?? null);
    gl.uniform3fv(this.u.skinGain, toneGain(volume));

    this.yaw = opts.yaw ?? -0.55;
    this.pitch = opts.pitch ?? 0.42;
    this.dist = opts.dist ?? 2.05;
    this.cut0 = ((volume.meta.cut_index + 0.5) / nz - 0.5) * 2 * this.box[2];
    this.spin = opts.spin ?? true;
    this.rindTint = opts.rindTint ?? [0.46, 0.4, 0.34];
    this.skin = opts.skin ?? "rind";
    this.rind = opts.rind ?? NEUTRAL_RIND;
    this.scale = opts.scale ?? 0.62;
    this.shift = opts.shift ?? [0, 0];
    this.bindInput();
    this.resize();
    const onResize = (): void => this.resize();
    window.addEventListener("resize", onResize);
    this.off.push(() => window.removeEventListener("resize", onResize));
    this.loop = (now: number): void => {
      if (!this.running) return;
      if (this.held || !this.onScreen) {
        this.asleep = true; // no frames until wake()
        this.last = null;
        return;
      }
      this.frame(now);
      requestAnimationFrame(this.loop);
    };
    requestAnimationFrame(this.loop);
    // off screen (scrolled away, or display:none) draws nothing
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => {
        this.onScreen = es.some((e) => e.isIntersecting);
        this.wake();
      });
      io.observe(canvas);
      this.off.push(() => io.disconnect());
    }
  }

  private loop: (now: number) => void;

  /** Hold the view still (no frames drawn) while the page hides it, e.g. behind the
   * rendered face; false resumes. */
  set paused(v: boolean) {
    this.held = v;
    this.wake();
  }
  get paused(): boolean {
    return this.held;
  }

  private wake(): void {
    if (this.asleep && this.running && !this.held && this.onScreen) {
      this.asleep = false;
      requestAnimationFrame(this.loop);
    }
  }

  private tex(unit: number, internal: number, fmt: number, data: Uint8Array, nx: number, ny: number, nz: number): void {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(gl.TEXTURE_3D, 0, internal, nx, ny, nz, 0, fmt, gl.UNSIGNED_BYTE, data);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, p, gl.LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, p, gl.CLAMP_TO_EDGE);
  }

  /** mask: exact levels (codes, not colours), white when absent. */
  private tex2d(unit: number, img: HTMLImageElement | undefined, mask = false): void {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    if (this.faceTex[unit]) gl.deleteTexture(this.faceTex[unit]!); // a face swapped for another
    this.faceTex[unit] = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.faceTex[unit]!);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    if (mask) gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, img);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(mask ? [255, 255, 255] : [0, 0, 0]));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
    // the renders get mip levels (the face is often drawn smaller than they are; the
    // shader picks the level); the masks' codes are never blended across levels
    if (!mask) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mask ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  resize(): void {
    const dpr = this.res;
    const r = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(2, Math.round(r.width * dpr));
    this.canvas.height = Math.max(2, Math.round(r.height * dpr));
    this.frames = [];
    this.settle = RES_SETTLE;
  }

  private bindInput(): void {
    const c = this.canvas;
    let drag: { x: number; y: number; yaw: number; pitch: number } | null = null;
    // a drag counts (stops the spin and the threshold's opening) only once the pointer
    // moves; where the canvas lets vertical swipes scroll the page (touch-action pan-y),
    // a touch only sideways: the browser sends a few moves before it cancels the pointer
    // for the scroll
    let moved = false;
    let panY = false;
    c.addEventListener("pointerdown", (e) => {
      drag = { x: e.clientX, y: e.clientY, yaw: this.yaw, pitch: this.pitch };
      moved = false;
      panY = e.pointerType === "touch" && getComputedStyle(c).touchAction.includes("pan-y");
    });
    c.addEventListener("pointermove", (e) => {
      if (!drag) return;
      if (!moved) {
        const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y);
        if (panY ? dx < 10 || dx < dy : Math.hypot(dx, dy) < 4) return;
        moved = true;
        c.setPointerCapture(e.pointerId);
        this.spin = false;
        this.touched = true;
      }
      this.yaw = drag.yaw - (e.clientX - drag.x) * 0.0045;
      this.pitch = Math.max(-1.45, Math.min(1.45, drag.pitch + (e.clientY - drag.y) * 0.0045));
    });
    const end = (): void => {
      drag = null;
    };
    c.addEventListener("pointerup", end);
    c.addEventListener("pointercancel", end);
    // keys: arrows turn the stone, + and - bring it nearer or farther
    if (!c.hasAttribute("tabindex")) c.tabIndex = 0;
    c.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 0.35 : 0.12;
      if (e.key === "ArrowLeft") this.yaw += step;
      else if (e.key === "ArrowRight") this.yaw -= step;
      else if (e.key === "ArrowUp") this.pitch = Math.max(-1.45, this.pitch - step);
      else if (e.key === "ArrowDown") this.pitch = Math.min(1.45, this.pitch + step);
      else if (e.key === "+" || e.key === "=") this.dist = Math.max(1.2, this.dist / 1.12);
      else if (e.key === "-" || e.key === "_") this.dist = Math.min(4, this.dist * 1.12);
      else return;
      e.preventDefault();
      this.spin = false;
      this.touched = true;
    });
    c.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.dist = Math.max(1.2, Math.min(4, this.dist * Math.exp(e.deltaY * 0.001)));
      },
      { passive: false },
    );
  }

  setCut(mm: number): void {
    this.cut = mm / (this.meta.voxel_mm * Math.max(...this.dims));
    this.sawSet = [this.cut, mm];
  }

  /** Where the saw stands: mm from the recipe's own cut, along its normal. */
  get cutMm(): number {
    // as setCut was given it, exactly (a face is drawn at, and marked with, this number);
    // where a page moves `cut` itself (the threshold's stone), worked out from it
    return this.cut === this.sawSet[0] ? this.sawSet[1] : this.cut * this.meta.voxel_mm * Math.max(...this.dims);
  }

  /** How near (mm) the saw must be to a face picture's cut for the picture to show at
   * all: it fades in over a voxel and a half. */
  get faceReachMm(): number {
    return 1.5 * this.meta.voxel_mm;
  }

  /** Whether the saw's plane crosses the stone (some solid voxel in its slice). */
  sawMeetsStone(): boolean {
    const [nx, ny, nz] = this.dims;
    const z = Math.round(this.meta.cut_index + this.cutMm / this.meta.voxel_mm);
    if (z < 0 || z >= nz) return false;
    const a = this.rgba;
    for (let i = z * ny * nx * 4 + 3, end = (z + 1) * ny * nx * 4; i < end; i += 4) if (a[i]! > 127) return true;
    return false;
  }

  /** The cuts that have a face picture (mm from the recipe's own cut). */
  facesAt(): number[] {
    return this.sawFaces.map((f) => f.atMm);
  }

  /** Add a face picture (one at the same cut is replaced). It shows while the saw
   * stands on its cut. */
  addFace(f: SawFace): void {
    this.sawFaces = this.sawFaces.filter((x) => Math.abs(x.atMm - f.atMm) > 1e-3);
    this.sawFaces.push(f);
    if (this.faceNow && !this.sawFaces.includes(this.faceNow)) this.faceNow = null;
    this.pickFace();
  }

  private useFace(f: SawFace | null): void {
    this.faceNow = f;
    this.tex2d(2, f?.look);
    this.tex2d(3, f?.lit ?? undefined);
    this.tex2d(4, f?.polish ?? undefined, true);
  }

  /** The face picture nearest the saw goes into the textures once the saw is within its
   * reach (a swap uploads a picture: not done while the saw is far from all of them). */
  private pickFace(): void {
    const mm = this.cutMm;
    let near: SawFace | null = null;
    for (const f of this.sawFaces) if (!near || Math.abs(mm - f.atMm) < Math.abs(mm - near.atMm)) near = f;
    if (near && near !== this.faceNow && (Math.abs(mm - near.atMm) < this.faceReachMm || !this.faceNow)) this.useFace(near);
  }

  cutRangeMm(): number {
    return this.box[2] * Math.max(...this.dims) * this.meta.voxel_mm;
  }

  private frame(now: number): void {
    const gl = this.gl;
    const raw = now - (this.last ?? now);
    const dt = Math.min(0.05, raw / 1000);
    this.last = now;
    this.measure(raw);
    if (this.spin) this.yaw += dt * 0.12;
    const ease = 1 - Math.exp(-dt * 3.2);
    this.open += (this.openTarget - this.open) * ease;
    this.light += (this.lightTarget - this.light) * (1 - Math.exp(-dt * 2.4));

    // the camera orbits the origin; the cut's normal is +z (the recipe's cut faces the viewer at yaw 0)
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const hingeX = this.box[0] * 1.04;
    const target: Vec3 = [this.open * hingeX, 0, 0]; // keep the opened pair centred
    // fit the stone to narrow screens (phones in portrait): back off until the whole
    // stone (about 1.05 wide) or the opened pair (about 2) fits the width; 0.8 is the
    // pair's old fit on a phone, which the closed stone now shares (it was framed at
    // about 125 % of the width, over the controls)
    const aspect = this.canvas.width / this.canvas.height;
    const fit = (0.8 * (1.05 + 0.95 * this.open)) / Math.max(aspect, 0.3);
    const dist = this.dist * Math.max(1 + 0.6 * this.open, fit);
    const eye: Vec3 = [target[0] + dist * sy * cp, target[1] + dist * sp, target[2] + dist * cy * cp];
    const f = normalize([target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]]);
    const r = normalize(cross(f, [0, 1, 0]));
    const up = cross(r, f);
    const inv = new Float32Array([...r, 0, ...up, 0, -f[0], -f[1], -f[2], 0, ...eye, 1]);

    const cutD = this.cut0 + this.cut;
    const hinge: Vec3 = [hingeX, 0, cutD]; // on the stone's right edge, in the cut plane

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform3fv(this.u.box, this.box);
    gl.uniform3fv(this.u.dims, this.dims);
    gl.uniformMatrix4fv(this.u.invView, false, inv);
    const tanF = Math.tan(0.5 * 0.62) * (1 / this.scale) * 0.62;
    gl.uniform2f(this.u.aspect, aspect, tanF);
    gl.uniform3fv(this.u.nrm, [0, 0, 1]);
    gl.uniform1f(this.u.cutD, cutD);
    gl.uniform1f(this.u.openA, this.open * Math.PI);
    gl.uniform3fv(this.u.hingeP, hinge);
    gl.uniform3fv(this.u.hingeA, [0, 1, 0]);
    gl.uniform1f(this.u.light, this.light);
    gl.uniform1f(this.u.time, (now - this.t0) / 1000);
    gl.uniform3fv(this.u.rindTint, this.rind.crust ?? this.rindTint);
    gl.uniform1f(this.u.skinStone, this.skin === "rind" ? 0 : 1);
    gl.uniform1f(this.u.frost, this.skin === "frosted" ? 1 : 0);
    const rl = this.rind;
    gl.uniform4f(this.u.rindVar, rl.pits, rl.scale, rl.patinaAmt, rl.window);
    gl.uniform3fv(this.u.rindSeed, rl.seed);
    gl.uniform3fv(this.u.patina, rl.patina);
    gl.uniform4f(this.u.rindStyle, rl.worn, rl.cap, rl.sparkle, rl.relief);
    gl.uniform4fv(this.u.speck, rl.speck);
    gl.uniform4fv(this.u.rindGrain, rl.grain);
    gl.uniform4fv(this.u.rindExtra, rl.extra);
    gl.uniform1f(this.u.weather, this.weather);
    gl.uniform2fv(this.u.shift, this.shift);
    gl.uniform4fv(this.u.faceMap, this.faceMap);
    // a face picture only on its own cut: within a voxel and a half of it, fading out
    this.pickFace();
    const face = this.faceNow;
    this.faceMix = face ? Math.max(0, 1 - Math.abs(this.cutMm - face.atMm) / this.faceReachMm) : 0;
    gl.uniform1f(this.u.faceMix, this.faceMix);
    gl.uniform1f(this.u.litOn, face?.lit ? 1 : 0);
    gl.uniform1f(this.u.sawGlow, Math.max(0, 1 - this.open * 4) * this.sawOn);
    gl.uniform1f(this.u.pxH, this.canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.onframe?.(this);
  }

  /** Steps the resolution down when a window of frames runs slow (res.ts); measured
   * only while the stone is not opening or closing (never resized mid-movement), and
   * not just after a start or a resize. */
  private measure(ms: number): void {
    // a pause (a hidden tab, a long task) is not the view drawing slowly
    if (ms <= 0 || ms > 1000 || Math.abs(this.open - this.openTarget) > 0.005) {
      this.frames = [];
      return;
    }
    if (this.settle > 0) {
      this.settle--;
      return;
    }
    this.frames.push(ms);
    if (this.frames.length < RES_WINDOW) return;
    const next = resStep(this.res, window.devicePixelRatio || 1, this.frames);
    this.frames = [];
    if (next < this.res) {
      this.res = next;
      this.resize();
    }
  }

  destroy(): void {
    this.running = false;
    for (const f of this.off) f();
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
