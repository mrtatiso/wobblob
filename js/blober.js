/* ============ BLOB AVATAR (your profile picture) · drawn by blober's engine ============
   Required Notice: Copyright (c) 2026 tat (https://github.com/mrtatiso/blober) */
const Blobs = (() => {
const VERSION = "bna1-pre";

// ---------- numbers from a seed ----------

function hash4(str) {                       // cyrb128
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067); h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213); h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067); h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213); h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
}

function seeded(seed) {                     // sfc32
  let [a, b, c, d] = hash4("blober|" + seed);
  const next = () => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11); c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) next();
  return next;
}

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const gauss = r => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(6.2831853 * r());
const qv = v => Math.round(clamp(v) * 255) / 255;          // genes live on 256 steps, so they round-trip
const F = v => (Math.round(v * 10) / 10).toFixed(1).replace("-0.0", "0.0");

// ---------- distance fields: negative inside ----------

const circle = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
function capsule(x, y, ax, ay, bx, by, r) {
  const vx = bx - ax, vy = by - ay;
  const t = clamp(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1));
  return Math.hypot(x - ax - vx * t, y - ay - vy * t) - r;
}
function smin(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; }
const smax = (a, b, k) => -smin(-a, -b, k);
function polygon(corners, radius) {
  return (x, y) => {
    const n = corners.length; let d = 9, pos = 0;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = corners[i], [bx, by] = corners[(i + 1) % n];
      d = Math.min(d, capsule(x, y, ax, ay, bx, by, 0));
      if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0) pos++;
    }
    return (pos === n || pos === 0 ? -d : d) - radius;
  };
}

// ---------- genome ----------
// s: 16 shape genes · f: 10 face genes · e: eye style · m: mouth style
// a: 7 arm genes (a0 = has arms) · l: 7 leg genes (l0 = has legs) · c: color

const NS = 16, NF = 10, NL = 7, NT = 8, NE = 9;   // NE: eye styles in bna1 (lentes are gone)
const PALETTE = ["#7ec8f0", "#9bd36a", "#f7a440", "#f48aa0", "#a77be0", "#ef5f57", "#5fd0c4", "#f5d14a",
                 "#c2a6f0", "#ff9e7a", "#9aa6b2", "#3d4fb5", "#3f9a83", "#6b4fb8", "#e8453c", "#f2ce3a"];
const ARMS_ON = .6, LEGS_ON = .45, ANT_ON = .55;
const LIMB_KEY = { arms: "a", legs: "l", antennas: "t" }, LIMB_ON = { arms: ARMS_ON, legs: LEGS_ON, antennas: ANT_ON };
const isOn = (part, g) => g[LIMB_KEY[part]][0] >= LIMB_ON[part];

const hexOf = arr => arr.map(v => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
const fromHex = (h, n) => Array.from({ length: n }, (_, i) => parseInt(h.slice(2 * i, 2 * i + 2), 16) / 255);
const genome = g => `s=${hexOf(g.s)} f=${hexOf(g.f)} e=${g.e} m=${g.m} t=${hexOf(g.t)} a=${hexOf(g.a)} l=${hexOf(g.l)} c=${g.c}`;

function parseGenome(line) {
  const kv = {};
  for (const t of line.trim().split(/\s+/)) { const i = t.indexOf("="); if (i > 0) kv[t.slice(0, i)] = t.slice(i + 1); }
  const hx = (k, n) => { if (!new RegExp(`^[0-9a-f]{${2 * n}}$`).test(kv[k] || "")) throw new Error(k); return fromHex(kv[k], n); };
  const int = (k, n) => { const v = Number(kv[k]); if (!(Number.isInteger(v) && v >= 0 && v < n)) throw new Error(k); return v; };
  return { s: hx("s", NS), f: hx("f", NF), e: int("e", NE), m: int("m", 10), t: hx("t", NT), a: hx("a", NL), l: hx("l", NL), c: int("c", PALETTE.length) };
}

// ---------- shape: 16 numbers → one smooth body, endless variety ----------

function shapeParams(G) {
  const lin = (v, t) => v < t ? 0 : (v - t) / (1 - t);
  const aspect = .72 + G[0] * .66, bd = G[14] - .5;
  return {
    a: Math.sqrt(aspect), b: 1 / Math.sqrt(aspect),
    p: 2 + G[1] * G[1] * 4,                               // round → squarish
    poly: lin(G[2], .5), n: 3 + Math.floor(G[3] * 5.99),  // polygon blend, 3 to 8 sides
    taper: (G[4] - .5) * 1.0,                             // wide top ↔ wide bottom
    lobe: lin(G[5], .45) * .3, nl: 3 + Math.floor(G[6] * 9.99), sharp: .35 + G[7] * G[7] * 3.2,   // flower ↔ star
    ears: lin(G[8], .62), earSpread: G[9],
    arch: lin(G[10], .66), cleft: lin(G[11], .72),        // gap underneath · heart dip on top
    wob: G[12] * G[12] * .13, ph: G[13] * 6.2832,         // blobby wobble
    bend: Math.abs(bd) < .22 ? 0 : Math.sign(bd) * (Math.abs(bd) - .22) / .28 * .42,
    rot: G[15],
  };
}

const FAMILY_GENES = { poly: [2, .5], lobe: [5, .45], ears: [8, .62], arch: [10, .66], cleft: [11, .72] };

function famOf(s) {
  const P = shapeParams(s);
  if (P.lobe) return P.sharp > 1.5 ? "estrella" : "flor";
  if (P.arch) return "arco";
  if (P.cleft) return "corazón";
  if (P.poly > .45) return P.n === 3 ? "triángulo" : P.n === 4 ? "cuadro" : "polígono";
  if (P.ears) return "orejas";
  if (P.bend) return "frijol";
  return "bola";
}

function field(P) {
  const { a, b, p, poly, n, taper, lobe, nl, sharp, ears, earSpread, arch, cleft, wob, ph, bend, rot } = P;
  let polyF = null;
  if (poly > 0) {
    const r0 = -Math.PI / 2 + rot * 2 * Math.PI / n, rr = .3, corners = [];
    for (let i = 0; i < n; i++) { const t = r0 + 2 * Math.PI * i / n; corners.push([Math.cos(t) * (a * 1.1 - rr * .5), Math.sin(t) * (b * 1.1 - rr * .5)]); }
    polyF = polygon(corners, rr);
  }
  const amp = lobe * (1 + sharp * .35), rotL = rot * 2 * Math.PI / nl - Math.PI / 2;
  const earR = .15 + ears * .2, ey = -b * .92, ex = (earSpread < .25 ? 0 : .22 + earSpread * .38) * a * Math.max(.45, 1 - taper * .9 * b);
  const archR = (.1 + arch * .2) * a, archTop = b * (1 - arch * 1.0), cleftR = .13 + cleft * .2;
  return (x0, y0) => {
    const yb = y0 - bend * x0 * x0 + bend * .35;
    let x = x0, y = yb;
    const t = Math.atan2(y, x);
    let m = 1;
    if (amp) m += amp * (Math.pow(.5 + .5 * Math.cos(nl * (t - rotL)), sharp) - .45);
    if (wob) m += (1 - Math.min(.8, lobe * 3)) * wob * (Math.cos(2 * t + ph) * .6 + Math.cos(3 * t + ph * 1.7) * .4 + Math.cos(5 * t + ph * 2.3) * .2);
    x /= m; y /= m;
    const tx = x / Math.max(.4, 1 + taper * y);
    const tt = Math.atan2(y, tx), c = Math.abs(Math.cos(tt)) / a, s = Math.abs(Math.sin(tt)) / b;
    let d = Math.hypot(tx, y) - Math.pow(Math.pow(c, p) + Math.pow(s, p), -1 / p);
    if (polyF) d = d * (1 - poly) + polyF(tx, y) * poly;
    d *= m;
    if (ears) { d = smin(d, circle(x0, yb, ex, ey, earR), .22); if (ex) d = smin(d, circle(x0, yb, -ex, ey, earR), .22); }
    if (arch) d = smax(d, -capsule(x0, yb, 0, b * 1.5, 0, archTop, archR), .12);
    if (cleft) d = smax(d, -circle(x0, yb, 0, -b * 1.13, cleftR), .14);
    return d;
  };
}

// ---------- outline: marching squares, smooth, even points ----------

function trace(f, n = 110, span = 2.05) {
  const step = 2 * span / n, xs = [];
  for (let i = 0; i <= n; i++) xs.push(-span + i * step);
  const v = xs.map(y => xs.map(x => f(x, y)));
  const edges = new Map(), at = new Map();
  const cross = (i0, j0, i1, j1) => {
    const a = v[j0][i0], b = v[j1][i1], t = a !== b ? a / (a - b) : .5;
    const p = [xs[i0] + (xs[i1] - xs[i0]) * t, xs[j0] + (xs[j1] - xs[j0]) * t], key = p[0].toFixed(6) + "," + p[1].toFixed(6);
    at.set(key, p); return key;
  };
  const link = (a, b) => { (edges.get(a) || edges.set(a, []).get(a)).push(b); (edges.get(b) || edges.set(b, []).get(b)).push(a); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], pts = [];
    for (let k = 0; k < 4; k++) {
      const p = c[k], q = c[(k + 1) % 4];
      if ((v[p[1]][p[0]] < 0) !== (v[q[1]][q[0]] < 0)) pts.push(cross(p[0], p[1], q[0], q[1]));
    }
    for (let k = 0; k + 1 < pts.length; k += 2) link(pts[k], pts[k + 1]);
  }
  let best = [];
  const seen = new Set();
  for (const start of edges.keys()) {
    if (seen.has(start)) continue;
    const loop = [start]; let prev = null, cur = start; seen.add(start);
    for (;;) {
      const nxt = edges.get(cur).find(p => p !== prev && !seen.has(p));
      if (nxt === undefined) break;
      loop.push(nxt); seen.add(nxt); prev = cur; cur = nxt;
    }
    if (loop.length > best.length) best = loop;
  }
  return best.map(k => at.get(k));
}

function smooth(pts, passes = 2) {
  for (let p = 0; p < passes; p++) {
    const n = pts.length;
    pts = pts.map((q, i) => { const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n]; return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4]; });
  }
  return pts;
}

function resample(pts, n = 140) {
  const m = pts.length, seg = pts.map((p, i) => Math.hypot(pts[(i + 1) % m][0] - p[0], pts[(i + 1) % m][1] - p[1]));
  const total = seg.reduce((s, x) => s + x, 0), out = [];
  let i = 0, walked = 0;
  for (let k = 0; k < n; k++) {
    const target = total * k / n;
    while (i < m - 1 && walked + seg[i] < target) { walked += seg[i]; i++; }
    const t = seg[i] ? (target - walked) / seg[i] : 0, a = pts[i], b = pts[(i + 1) % m];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

const area = pts => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const goodLoop = l => l.length > 30 && area(l) > .8 && l.every(([x, y]) => Math.abs(x) < 1.98 && Math.abs(y) < 1.98);

function curve(pts) {
  const n = pts.length, d = [`M${F(pts[0][0])} ${F(pts[0][1])}`];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d.push(`C${F(p1[0] + (p2[0] - p0[0]) / 6)} ${F(p1[1] + (p2[1] - p0[1]) / 6)} ${F(p2[0] - (p3[0] - p1[0]) / 6)} ${F(p2[1] - (p3[1] - p1[1]) / 6)} ${F(p2[0])} ${F(p2[1])}`);
  }
  return d.join(" ") + "Z";
}

function inside(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function edgeDist(pts, x, y) {
  let d = 1e9;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; d = Math.min(d, capsule(x, y, a[0], a[1], b[0], b[1], 0)); }
  return d;
}

// ---------- a body: path, depth inside, normals along the edge ----------

const bodyCache = new Map();
function body(s) {
  const key = hexOf(s);
  if (bodyCache.has(key)) return bodyCache.get(key);
  let P = shapeParams(s), loop = trace(field(P)), ok = goodLoop(loop);
  if (!ok) { P = Object.assign({}, P, { arch: 0, cleft: 0, ears: 0, lobe: P.lobe * .5, wob: P.wob * .5 }); loop = trace(field(P)); ok = goodLoop(loop); }
  if (!ok) { P = Object.assign({}, P, { lobe: 0, wob: 0, poly: 0, bend: 0 }); loop = trace(field(P)); ok = goodLoop(loop); }
  const raw = resample(smooth(loop, 2), 140);
  const xs = raw.map(p => p[0]), ys = raw.map(p => p[1]);
  const k = 72 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2, miny = Math.min(...ys), h = (Math.max(...ys) - miny) * k;
  const oy = 9 + (72 - h) / 2;
  const pts = raw.map(([x, y]) => [50 + (x - cx) * k, oy + (y - miny) * k]);
  const depth = [];                                         // 50 × 50 cells, 2 units each: distance to the edge, or 0 outside
  let deep = 0;
  for (let j = 0; j < 50; j++) {
    const row = [];
    for (let i = 0; i < 50; i++) {
      const X = 1 + 2 * i, Y = 1 + 2 * j, d = inside(pts, X, Y) ? edgeDist(pts, X, Y) : 0;
      row.push(d); deep = Math.max(deep, d);
    }
    depth.push(row);
  }
  const normals = pts.map((p, i) => {
    const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length];
    let nx = b[1] - a[1], ny = -(b[0] - a[0]); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    if (inside(pts, p[0] + nx * 1.5, p[1] + ny * 1.5)) { nx = -nx; ny = -ny; }
    return [nx, ny];
  });
  const B = { path: curve(pts), pts, normals, depth, deep, ok,
    minX: Math.min(...pts.map(p => p[0])), maxX: Math.max(...pts.map(p => p[0])),
    minY: Math.min(...pts.map(p => p[1])), maxY: Math.max(...pts.map(p => p[1])) };
  bodyCache.set(key, B);
  if (bodyCache.size > 600) bodyCache.delete(bodyCache.keys().next().value);
  return B;
}

const depthAt = (B, X, Y) => { const i = Math.round((X - 1) / 2), j = Math.round((Y - 1) / 2); return i < 0 || j < 0 || i > 49 || j > 49 ? 0 : B.depth[j][i]; };
function rowSpan(B, X, Y) {                                  // how far you can go left and right inside, from (X, Y)
  const j = clamp(Math.round((Y - 1) / 2), 0, 49), i0 = clamp(Math.round((X - 1) / 2), 0, 49);
  if (!B.depth[j][i0]) return [0, 0];
  let l = i0, r = i0;
  while (l > 0 && B.depth[j][l - 1]) l--;
  while (r < 49 && B.depth[j][r + 1]) r++;
  return [X - (1 + 2 * l), (1 + 2 * r) - X];
}

// ---------- face: placed by the body, nudged by its genes ----------

const INK = "#2a2230";
// how far apart the eyes are: from f1, but never so close that big eyes overlap
const eyeGap = (f, e) => { const base = 5.5 + f[1] * 5.5; return e === undefined ? base : Math.max(base, eyeRadius(e, f) * 1.18); };
const eyeTall = (e, f) => eyeRadius(e, f) * ({ 2: 1.5, 9: 1.2 }[eyeDraw(e)] || 1);   // half the height of one eye
const eyeDraw = e => e < 5 ? e : e + 1;      // bna1 eye → prototype drawing (lentes, 5, is gone)
function eyeHalf(e0, f) {                    // half the width of the eyes, to make them fit
  const z = f[0], e = eyeDraw(e0);
  if (e === 6) return 5 + z * 4;
  return eyeGap(f, e0) + [1.9 + z * 2, 3.9 + z * 3.2, 2 + z * 1.6, 3.8 + z * 2, 3.8 + z * 2, 4.1 + z * 2, 0, 2.4 + z * 2, 3.8 + z * 2, 3.5 + z * 2.5][e];
}
const mouthY = f => 6.5 + f[7] * 5;

function placeFace(B, g) {
  const f = g.f, cells = [];
  for (let j = 0; j < 50; j++) for (let i = 0; i < 50; i++) if (B.depth[j][i]) cells.push([1 + 2 * i, 1 + 2 * j, B.depth[j][i]]);
  const cand = cells.filter(c => c[2] >= B.deep * .55), core = cells.filter(c => c[2] >= B.deep * .85);
  const top = Math.min(...cand.map(c => c[1])), cy = core.reduce((s, c) => s + c[1], 0) / core.length, cx = core.reduce((s, c) => s + c[0], 0) / core.length;
  const rowX = y => { const row = cells.filter(c => Math.abs(c[1] - y) <= 1.2 && c[2] >= B.deep * .4); return row.length ? row.reduce((s, c) => s + c[0], 0) / row.length : cx; };
  let fy = top + 1 + (cy - top) * (.08 + .92 * f[2]);          // f2: high up ↔ at the center of mass
  let fx = rowX(fy);
  const [l0, r0] = rowSpan(B, fx, fy);
  fx += (f[9] - .5) * 2 * Math.min(l0, r0) * .3;              // f9: face turned to one side
  const want = .9 + .8 * f[3], R = eyeRadius(g.e, f), Rv = eyeTall(g.e, f), gp = eyeDraw(g.e) === 6 ? [0] : [-eyeGap(f, g.e), eyeGap(f, g.e)];
  const fits = (x, y, s) => gp.every(dx => depthAt(B, x + dx * s, y) >= Math.max(R, Rv) * s * 1.18 + 1.2 && depthAt(B, x + dx * s, y - Rv * s) > 1)
    && (g.m === 0 || depthAt(B, x, y + mouthY(f) * s) > 2.6 * s);
  // and each eye socket of the skeleton, whole, inside the bone (and the mouth, below): the eye is always inside its socket, the socket inside the bone
  const bone = boneShape(B), sock = socketR(g.e, f) * 1.15;
  const inBone = (x, y, s) => gp.every(dx => { const X = x + dx * s; return inside(bone.pts, X, y) && edgeDist(bone.pts, X, y) >= sock * s + .8; });
  const mo = g.m ? mouthOutline(g.m, f) : null;            // the mouth hole too, whole, inside the bone
  const mouthIn = (x, y, s) => !mo || mo.p.every(([px, py]) => { const X = x + px * s, Y = y + (mouthY(f) + py) * s; return inside(bone.pts, X, Y) && edgeDist(bone.pts, X, Y) >= mo.r * s + .6; });
  const ok = (x, y, s) => fits(x, y, s) && inBone(x, y, s) && mouthIn(x, y, s);
  const tries = [[0, 0]];                                  // nearby spots, closest first; moving sideways costs more than up or down
  for (let rr = 2; rr <= 24; rr += 2) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; tries.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  tries.sort((p, q) => Math.hypot(p[0] * 1.6, p[1]) - Math.hypot(q[0] * 1.6, q[1]));
  let s = want;
  const search = (ox, oy, lo) => { for (; s >= lo; s *= .93) for (const [dx, dy] of tries) if (ok(ox + dx, oy + dy, s)) return [ox + dx, oy + dy]; return null; };
  let found = search(fx, fy, want * .6);                   // where the genes want it, a little smaller if needed
  if (!found) { s = want * .6; found = search(cx, cy - 2, want * .3); }   // else around the thickest spot, smaller still
  if (found) [fx, fy] = found; else { fx = cx; fy = cy - 2; s = want * .3; }
  return { x: fx, y: fy, s, fit: !!found };                // fit false: no face fits this body, the blob is not made
}

function eyesSVG(e0, f) {
  const e = eyeDraw(e0);
  const z = f[0], g = eyeGap(f, e0), lx = clamp((f[4] - .5) * 2 + (f[9] - .5) * .8, -1, 1), ly = (f[5] - .5) * 1.6;
  const dot = (x, r, y = 0, fill = "K") => `<circle cx="${F(x)}" cy="${F(y)}" r="${F(r)}" fill="${fill}"/>`;
  const wh = (x, r, y = 0) => `<circle cx="${F(x)}" cy="${F(y)}" r="${F(r)}" fill="#fff"/>`;
  const arc = (x, w, up) => `<path d="M${F(x - w)} ${F(w * .4 * up)}q${F(w)} ${F(-w * 1.1 * up)} ${F(2 * w)} 0" stroke="K" stroke-width="2.3" fill="none" stroke-linecap="round"/>`;
  const pupil = (x, R, px = lx) => wh(x, R) + dot(x + px * R * .38, R * .56, ly * R * .38, INK);
  const shine = (x, r) => dot(x, r) + `<circle cx="${F(x - r * .35)}" cy="${F(-r * .38)}" r="${F(r * .36)}" fill="#fff"/>`;
  switch (e) {
    case 0: { const r = 1.9 + z * 2; return dot(-g, r) + dot(g, r); }
    case 1: { const R = 3.4 + z * 3.2; return pupil(-g, R) + pupil(g, R); }
    case 2: { const rx = 2 + z * 1.6, ry = rx * 1.5, o = (x) => `<ellipse cx="${F(x)}" cy="0" rx="${F(rx)}" ry="${F(ry)}" fill="K"/><circle cx="${F(x - rx * .3)}" cy="${F(-ry * .4)}" r="${F(rx * .35)}" fill="#fff"/>`; return o(-g) + o(g); }
    case 3: { const w = 2.8 + z * 2; return arc(-g, w, 1) + arc(g, w, 1); }
    case 4: { const w = 2.8 + z * 2; return arc(-g, w, -1) + arc(g, w, -1); }
    case 5: { const w = 2.6 + z * 2, hh = w * .8, r = (x) => `<rect x="${F(x - w)}" y="${F(-hh)}" width="${F(2 * w)}" height="${F(hh * 1.7)}" rx="${F(hh * .7)}" fill="${INK}"/>`;
      return r(-g) + r(g) + `<path d="M${F(-g + w * .6)} ${F(-hh * .5)}H${F(g - w * .6)}" stroke="${INK}" stroke-width="1.6"/><path d="M${F(-g - w * .5)} ${F(-hh * .2)}l${F(w * .6)} ${F(-hh * .5)}M${F(g - w * .5)} ${F(-hh * .2)}l${F(w * .6)} ${F(-hh * .5)}" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".7"/>`; }
    case 6: { const R = 5 + z * 4; return pupil(0, R); }
    case 7: { const r = 2.4 + z * 2; return shine(-g, r) + shine(g, r); }
    case 8: { const r = 2.2 + z * 1.8; return shine(-g, r) + arc(g, r + 1, 1); }
    default: { const rx = 3 + z * 2.5, ry = rx * 1.2, o = (x, px) => `<ellipse cx="${F(x)}" cy="0" rx="${F(rx)}" ry="${F(ry)}" fill="#fff"/>` + dot(x + px * rx * .4, rx * .5, ly * ry * .3, INK);
      return o(-g, .7) + o(g, -.7); }
  }
}

function mouthSVG(m, f) {
  const w = 2.2 + f[6] * 3.4;
  const line = (d, width = 2.2) => `<path d="${d}" stroke="K" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  return ["",
    line(`M${F(-w)} 0q${F(w)} ${F(w * .9)} ${F(2 * w)} 0`),
    `<ellipse cx="0" cy="1" rx="${F(w * .55)}" ry="${F(w * .6)}" fill="K"/>`,
    `<path d="M${F(-w * 1.1)} 0h${F(w * 2.2)}q0 ${F(w * 1.5)} ${F(-w * 1.1)} ${F(w * 1.5)}q${F(-w * 1.1)} 0 ${F(-w * 1.1)} ${F(-w * 1.5)}z" fill="${INK}"/><path d="M${F(-w * .55)} ${F(w * 1.25)}q${F(w * .55)} ${F(-w * .7)} ${F(w * 1.1)} 0" fill="#e86a7a"/>`,
    line(`M${F(-w * .7)} 0h${F(w * 1.4)}`),
    line(`M${F(-w * .5)} 0q${F(w * .5)} ${F(w * .5)} ${F(w)} 0`, 2),
    line(`M${F(-w)} 0q${F(w * .5)} -2 ${F(w)} 0t${F(w)} 0`),
    line(`M${F(-w)} 0q${F(w * .5)} ${F(w * .7)} ${F(w)} 0q${F(w * .5)} ${F(w * .7)} ${F(w)} 0`),
    line(`M${F(-w)} ${F(w * .5)}q${F(w)} ${F(-w * .9)} ${F(2 * w)} 0`),
    line(`M${F(-w)} 0q${F(w)} ${F(w * .9)} ${F(2 * w)} 0`) + `<rect x="-1.4" y="${F(w * .2)}" width="2.8" height="2.6" rx=".6" fill="#fff"/>`,
  ][m];
}

// the outline of each mouth, as points around its center, and how far its line reaches past them (the stroke, or the shape's own radius)
function mouthOutline(m, f) {
  const w = 2.2 + f[6] * 3.4;
  return [null,
    { p: [[-w, 0], [w, 0], [0, w * .45], [-w * .5, w * .34], [w * .5, w * .34]], r: 1.1 },
    { p: [[0, 1]], r: w * .6 },
    { p: [[-w * 1.1, 0], [w * 1.1, 0], [0, w * 1.5], [-w * .8, w * 1.1], [w * .8, w * 1.1], [0, 0]], r: .3 },
    { p: [[-w * .7, 0], [w * .7, 0], [0, 0]], r: 1.1 },
    { p: [[-w * .5, 0], [w * .5, 0], [0, w * .25]], r: 1 },
    { p: [[-w, 0], [-w * .5, -1], [0, 0], [w * .5, 1], [w, 0]], r: 1.1 },
    { p: [[-w, 0], [-w * .5, w * .35], [0, 0], [w * .5, w * .35], [w, 0]], r: 1.1 },
    { p: [[-w, w * .5], [w, w * .5], [0, w * .05], [-w * .5, w * .16], [w * .5, w * .16]], r: 1.1 },
    { p: [[-w, 0], [w, 0], [0, w * .45], [-1.4, w * .2], [1.4, w * .2], [-1.4, w * .2 + 2.6], [1.4, w * .2 + 2.6]], r: 1.1 },
  ][m];
}

// ---------- arms and legs: always curved, anchored on the edge, pointing out of it ----------

const rot = ([x, y], t) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)];
const norm = ([x, y]) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

function limbPath(N, D, L, curl, w, mirror) {
  const E = [D[0] * L, D[1] * L], P = [-D[1], D[0]], c = curl * (mirror ? -1 : 1);
  const c1 = [N[0] * L * .4, N[1] * L * .4], c2 = [E[0] - D[0] * L * .35 + P[0] * c * L * .55, E[1] - D[1] * L * .35 + P[1] * c * L * .55];
  return { E, svg: `<path d="M0 0C${F(c1[0])} ${F(c1[1])} ${F(c2[0])} ${F(c2[1])} ${F(E[0])} ${F(E[1])}" stroke="D" stroke-width="${F(w)}" fill="none" stroke-linecap="round"/>` };
}

function arms(B, g, face) {
  const a = g.a, L = 7 + a[2] * 13, w = 3 + a[3] * 2.8;
  const Y = face.y + (B.maxY - face.y) * (.12 + .62 * a[1]);
  const swing = (-55 + a[4] * 130) * Math.PI / 180, curl = (a[5] < .5 ? -1 : 1) * (.3 + Math.abs(a[5] - .5) * 1.2);
  const out = {};
  for (const side of [-1, 1]) {
    let idx = -1;
    B.pts.forEach((p, i) => { if (Math.abs(p[1] - Y) < 2.6 && (idx < 0 || (p[0] - B.pts[idx][0]) * side > 0)) idx = i; });
    if (idx < 0) idx = B.pts.reduce((m, p, i) => (p[0] * side > B.pts[m][0] * side ? i : m), 0);
    const A = B.pts[idx]; let N = B.normals[idx];
    if (N[0] * side < .2) N = norm([N[0] + side * .8, N[1]]);       // never into the body
    const D = rot(N, swing * (N[0] < 0 ? -1 : 1));
    const lp = limbPath(N, D, L, curl, w, side > 0);
    const hand = a[6] > .55 ? `<circle cx="${F(lp.E[0])}" cy="${F(lp.E[1])}" r="${F(w * .66)}" fill="D"/>` : "";
    out[side < 0 ? "arm-left" : "arm-right"] = { x: A[0] - N[0] * w * .6, y: A[1] - N[1] * w * .6, svg: lp.svg + hand };
  }
  return out;
}

function legs(B, g) {
  const l = g.l, w = 3.2 + l[3] * 2.8, W = B.maxX - B.minX, cx = (B.maxX + B.minX) / 2;
  const curl = (l[5] < .5 ? -1 : 1) * (.25 + Math.abs(l[5] - .5) * 1.1), splay = l[4] * .75;
  const out = {};
  for (const side of [-1, 1]) {
    const hx = cx + side * (.1 + l[1] * .26) * W;
    let idx = -1;
    B.pts.forEach((p, i) => { if (Math.abs(p[0] - hx) < 2.6 && (idx < 0 || p[1] > B.pts[idx][1])) idx = i; });
    if (idx < 0) idx = B.pts.reduce((m, p, i) => (p[1] > B.pts[m][1] ? i : m), 0);
    const A = B.pts[idx], N = B.normals[idx];
    const D = norm([side * splay + N[0] * .25, 1 + Math.max(0, N[1]) * .25]);
    const ax = A[0] - N[0] * w * .9, ay = A[1] - N[1] * w * .9;
    const foot = l[6] > .5 ? w * .6 : 0;
    const L = Math.min(6 + l[2] * 12, (97 - foot - ay) / Math.max(.5, D[1]));
    const lp = limbPath([0, 1], D, L, curl, w, side > 0);
    const shoe = foot ? `<ellipse cx="${F(lp.E[0] + side * w * .45)}" cy="${F(lp.E[1])}" rx="${F(w * (.85 + (l[6] - .5) * .8))}" ry="${F(w * .6)}" fill="D"/>` : "";
    out[side < 0 ? "leg-left" : "leg-right"] = { x: ax, y: ay, svg: lp.svg + shoe };
  }
  return out;
}

// ---------- antennas: from the top edge outward; (0, 0) is the base, so they sway from there ----------

const ANT_STYLES = ["pelo", "bolita", "hoja", "rizo", "mechón", "brote"];
function antennaSVG(style, D, L, bend, w, tip) {
  const E = [D[0] * L, D[1] * L], P = [-D[1], D[0]];
  const C1 = [D[0] * L * .45 + P[0] * bend * L * .45, D[1] * L * .45 + P[1] * bend * L * .45];
  const stem = (Ln = 1, width = w) => `<path d="M0 0Q${F(C1[0] * Ln)} ${F(C1[1] * Ln)} ${F(E[0] * Ln)} ${F(E[1] * Ln)}" stroke="D" stroke-width="${F(width)}" fill="none" stroke-linecap="round"/>`;
  const ang = Math.atan2(D[1], D[0]) * 180 / Math.PI;
  const leaf = (x, y, a, rx, ry) => `<ellipse cx="0" cy="0" rx="${F(rx)}" ry="${F(ry)}" fill="D" transform="translate(${F(x)} ${F(y)}) rotate(${F(a)}) translate(${F(rx * .8)} 0)"/>`;
  switch (style) {
    case 0: return stem(1, w * .7);
    case 1: return stem() + `<circle cx="${F(E[0])}" cy="${F(E[1])}" r="${F(2.2 * tip)}" fill="D"/>`;
    case 2: return stem(.8) + leaf(E[0] * .8, E[1] * .8, ang + bend * 25, 3.4 * tip, 1.6 * tip);
    case 3: { const r = 2 * tip, s = bend < 0 ? 0 : 1;
      return stem() + `<path d="M${F(E[0])} ${F(E[1])}a${F(r)} ${F(r)} 0 1 ${s} ${F(P[0] * r * 2 * (s ? 1 : -1))} ${F(P[1] * r * 2 * (s ? 1 : -1))}" stroke="D" stroke-width="${F(w)}" fill="none" stroke-linecap="round"/>`; }
    case 4: return [-.45, 0, .45].map(da => { const d = rot(D, da), l = L * (da ? .7 : .85); return `<path d="M0 0q${F(d[0] * l * .5 + P[0] * bend * l * .3)} ${F(d[1] * l * .5 + P[1] * bend * l * .3)} ${F(d[0] * l)} ${F(d[1] * l)}" stroke="D" stroke-width="${F(w * .7)}" fill="none" stroke-linecap="round"/>`; }).join("");
    default: return stem(.65) + leaf(E[0] * .65, E[1] * .65, ang - 40, 2.6 * tip, 1.3 * tip) + leaf(E[0] * .65, E[1] * .65, ang + 40, 2.6 * tip, 1.3 * tip);
  }
}

function antennas(B, g) {
  const t = g.t, two = t[2] >= .5, style = Math.min(5, Math.floor(t[1] * 6));
  const L = 5 + t[3] * 11, bend = (t[4] - .5) * 2, spread = t[5], side = (t[6] - .5) * 2, tip = .75 + t[7] * .9, w = 2.2;
  const Wd = B.maxX - B.minX, cx = (B.maxX + B.minX) / 2;
  const xs = two ? [-1, 1].map(k => cx + k * (.08 + spread * .2) * Wd + side * Wd * .1) : [cx + side * Wd * .25];
  const out = {};
  xs.forEach((hx, k) => {
    let idx = -1;
    B.pts.forEach((p, i) => { if (Math.abs(p[0] - hx) < 2.6 && (idx < 0 || p[1] < B.pts[idx][1])) idx = i; });
    if (idx < 0) idx = B.pts.reduce((m, p, i) => (p[1] < B.pts[m][1] ? i : m), 0);
    const A = B.pts[idx], N = B.normals[idx], lean = two ? (k ? 1 : -1) * (.15 + spread * .45) : side * .3;
    const D = norm([N[0] * .5 + lean, Math.min(N[1], -.3) - .6]);       // mostly up, a little out
    const Lk = Math.max(3, Math.min(L, (A[1] - 2 - 2.5 * tip) / Math.max(.4, -D[1])));   // stays inside the 100 × 100 canvas
    out[`antenna-${k + 1}`] = { x: A[0] - N[0] * 1.2, y: A[1] - N[1] * 1.2, svg: antennaSVG(style, D, Lk, two && !k ? -bend : bend, w, tip) };
  });
  return out;
}

// ---------- the whole creature ----------

function dark(color, k = .76) {
  return "#" + [1, 3, 5].map(i => Math.floor(parseInt(color.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
}
const lum = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255); return .3 * r + .59 * g + .11 * b; };
const svgDoc = (box, inner, extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"${extra}>${inner}</svg>\n`;
const paint = (s, c) => s.replaceAll('"C"', `"${c}"`).replaceAll('"D"', `"${dark(c)}"`).replaceAll('"K"', `"${lum(c) < .42 ? "#fff" : INK}"`);

// ---------- the skeleton: the same creature in bone, a layer of its own ----------
// same silhouette (body and limbs), a socket for each eye (one for a cyclops), and the mouth shape, plain, only if it has one

const BONE = "#efe7d4", BONE_D = "#dccfb2", HOLE = "#1d1416";
function eyeRadius(e, f) {
  const z = f[0], st = eyeDraw(e);
  return st === 6 ? 5 + z * 4 : st === 1 ? 3.4 + z * 3.2 : st === 9 ? 3 + z * 2.5 : st === 0 ? 1.9 + z * 2 : st === 2 ? 2.4 + z * 1.9 : 2.8 + z * 2;
}
// the bone is not a scaled copy: it is the body's own outline pulled inward by a margin, so it never touches the skin
const socketR = (e, f) => eyeRadius(e, f) * 1.12 + .5;    // an eye socket: this wide, 1.15 times as tall
function boneShape(B) {                                    // the body bone, worked out once per body: { pts, path }
  if (B.bone) return B.bone;
  let r = null;
  for (const m of [Math.max(3.5, Math.min(7, B.deep * .22)), 3, 2]) if ((r = insetPath(B, m))) break;
  return (B.bone = r || { pts: B.pts, path: B.path });
}
function insetPath(B, m) {
  const at = (x, y) => {                                   // distance to the skin, from the body's depth grid (bilinear)
    const fx = (x - 1) / 2, fy = (y - 1) / 2, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
    const D = (a, b) => (a < 0 || b < 0 || a > 49 || b > 49 ? 0 : B.depth[b][a]);
    return D(i, j) * (1 - u) * (1 - v) + D(i + 1, j) * u * (1 - v) + D(i, j + 1) * (1 - u) * v + D(i + 1, j + 1) * u * v;
  };
  const loop = trace((u, v) => m - at(50 + u * 24.4, 50 + v * 24.4), 90);
  if (loop.length < 20) return null;
  const pts = resample(smooth(loop.map(([u, v]) => [50 + u * 24.4, 50 + v * 24.4]), 3), 90);
  return area(pts) < 40 ? null : { pts, path: curve(pts) };
}
const thinBone = s => s                                   // limb bones: the same line, about half as thick, inside the limb
  .replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${F(w * .5)}"`)
  .replace(/ (r|rx|ry)="([\d.]+)"/g, (_, k, v) => ` ${k}="${F(v * .55)}"`);
const boneLimb = s => thinBone(s).replaceAll('"D"', `"${BONE_D}"`).replaceAll('"C"', `"${BONE}"`);
function skeletonSVG(B, g, face, limbs) {                 // → { composite, body }: the whole skeleton, and the body bone alone
  const bone = boneLimb, out = [];
  for (const id of ["antenna-1", "antenna-2", "leg-left", "leg-right", "arm-left", "arm-right"]) if (limbs[id]) out.push(`<g transform="translate(${F(limbs[id].x)} ${F(limbs[id].y)})">${bone(limbs[id].svg)}</g>`);
  const path = boneShape(B).path;
  out.push(`<path d="${path}" fill="${BONE}"/>`);
  const f = g.f, r = socketR(g.e, f), xs = eyeDraw(g.e) === 6 ? [0] : [-eyeGap(f, g.e), eyeGap(f, g.e)], s = face.s, holes = [];
  holes.push(`<g transform="translate(${F(face.x)} ${F(face.y)}) scale(${F(s)})">${xs.map(x => `<ellipse cx="${F(x)}" cy="0" rx="${F(r)}" ry="${F(r * 1.15)}" fill="${HOLE}"/>`).join("")}</g>`);
  if (g.m) {
    const m = mouthSVG(g.m, f).replaceAll('"K"', `"${HOLE}"`).replaceAll(INK, HOLE).replaceAll("#e86a7a", HOLE).replaceAll('"#fff"', `"${HOLE}"`);
    holes.push(`<g transform="translate(${F(face.x)} ${F(face.y + mouthY(f) * s)}) scale(${F(s)})">${m}</g>`);
  }
  const bodyBone = `<path d="${path}" fill="${BONE}"/><defs><clipPath id="bone"><path d="${path}"/></clipPath></defs><g clip-path="url(#bone)">${holes.join("")}</g>`;   // holes stay on the bone
  out.pop(); out.push(bodyBone);
  return { composite: svgDoc("0 0 100 100", out.join("")), body: svgDoc("0 0 100 100", bodyBone) };
}

// ---------- the insides: noodles packed in the body, a layer of their own ----------

const GUT = "#ec7d87", GUT_D = "#a8323f", GUT_L = "#f8b6bc", FLESH_IN = "#7a1a28";
function insidesSVG(B, g) {
  const r = seeded("insides|" + genome(g)), lumps = [], strands = [];
  const open = pts => { let d = `M${F(pts[0][0])} ${F(pts[0][1])}`; for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += `Q${F(pts[i][0])} ${F(pts[i][1])} ${F(mx)} ${F(my)}`; } const l = pts[pts.length - 1]; return d + `L${F(l[0])} ${F(l[1])}`; };
  const LUMP = ["#c94a5a", "#e06a78", "#9e2c3c", "#d65c6b"];
  for (let y = B.minY + 3; y < B.maxY; y += 6.5) for (let x = B.minX + 3; x < B.maxX; x += 6.5) {
    const jx = x + (r() - .5) * 4, jy = y + (r() - .5) * 4;
    if (depthAt(B, jx, jy) < 1.5) continue;
    if (r() < .55) {                                       // a short noodle that curls where it fits
      let px = jx, py = jy, a = r() * 6.283; const pts = [[px, py]];
      for (let k = 0; k < 5; k++) { a += (r() - .5) * 2.2; const nx = px + Math.cos(a) * 3.6, ny = py + Math.sin(a) * 3.6; if (depthAt(B, nx, ny) < 1.2) break; px = nx; py = ny; pts.push([px, py]); }
      if (pts.length >= 3) { const d = open(pts);
        strands.push(`<path d="${d}" stroke="${GUT_D}" stroke-width="4.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${GUT}" stroke-width="2.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${GUT_L}" stroke-width=".8" fill="none" stroke-linecap="round" transform="translate(-.5 -.5)"/>`); }
    } else {                                               // a lump
      const rr = 1.8 + r() * 2;
      lumps.push(`<circle cx="${F(jx)}" cy="${F(jy)}" r="${F(rr)}" fill="${LUMP[Math.floor(r() * LUMP.length)]}"/><circle cx="${F(jx - rr * .3)}" cy="${F(jy - rr * .3)}" r="${F(rr * .35)}" fill="${GUT_L}" opacity=".6"/>`);
    }
  }
  return svgDoc("0 0 100 100", `<defs><clipPath id="in"><path d="${B.path}"/></clipPath></defs><g clip-path="url(#in)"><path d="${B.path}" fill="${FLESH_IN}"/>${lumps.join("")}${strands.join("")}</g>`);
}

const layerCache = new Map();
function render(g) {
  const B = body(g.s), face = placeFace(B, g), color = PALETTE[g.c];
  const limbs = Object.assign({}, isOn("antennas", g) ? antennas(B, g) : {}, isOn("legs", g) ? legs(B, g) : {}, isOn("arms", g) ? arms(B, g, face) : {});
  const pieces = {}, anchors = {}, groups = [];
  const put = (id, x, y, s, inner, local) => {
    anchors[id] = s === 1 ? { x: +F(x), y: +F(y) } : { x: +F(x), y: +F(y), scale: +F(s) };
    groups.push(`<g id="${id}" transform="translate(${F(x)} ${F(y)})${s === 1 ? "" : ` scale(${F(s)})`}">${inner}</g>`);
    pieces[id] = paint(svgDoc(local ? "-50 -50 100 100" : "0 0 100 100", inner), color);
  };
  for (const id of ["antenna-1", "antenna-2", "leg-left", "leg-right", "arm-left", "arm-right"]) if (limbs[id]) put(id, limbs[id].x, limbs[id].y, 1, limbs[id].svg, true);
  groups.push(`<g id="body"><path d="${B.path}" fill="C"/></g>`);
  pieces.body = paint(svgDoc("0 0 100 100", `<path d="${B.path}" fill="C"/>`), color);
  const s = face.s, g9 = eyeGap(g.f, g.e);
  if (g.f[8] > .62) { const bx = g.e === 5 ? 7 : g9 + 1.5, my = mouthY(g.f) * .45 + 1.5;
    put("blush", face.x, face.y, s, `<ellipse cx="${F(-bx)}" cy="${F(my)}" rx="3" ry="1.8" fill="#ff6f86" opacity=".45"/><ellipse cx="${F(bx)}" cy="${F(my)}" rx="3" ry="1.8" fill="#ff6f86" opacity=".45"/>`, true); }
  put("eyes", face.x, face.y, s, eyesSVG(g.e, g.f), true);
  if (g.m) put("mouth", face.x, face.y + mouthY(g.f) * s, s, mouthSVG(g.m, g.f), true);
  const key = genome(g);                                   // skeleton and insides take a moment to build: keep them per genome
  let L = layerCache.get(key);
  if (!L) { const sk = skeletonSVG(B, g, face, limbs); L = { skeleton: sk.composite, boneBody: sk.body, insides: insidesSVG(B, g) }; layerCache.set(key, L); if (layerCache.size > 400) layerCache.delete(layerCache.keys().next().value); }
  pieces.skeleton = L.skeleton; pieces.insides = L.insides; pieces["bone-body"] = L.boneBody;
  for (const id of ["antenna-1", "antenna-2", "leg-left", "leg-right", "arm-left", "arm-right"]) if (limbs[id]) pieces["bone-" + id] = svgDoc("-50 -50 100 100", boneLimb(limbs[id].svg));   // same anchors as the flesh limbs
  const creature = paint(svgDoc("0 0 100 100", groups.join(""), ` data-genome="${genome(g)}"`), color);
  return { creature, pieces, anchors, ok: B.ok && face.fit };
}

// ---------- making genomes: random, mutated, crossed ----------

const PARTS = ["shape", "face", "antennas", "arms", "legs", "color"];
const NEUTRAL_FACE = { f: [.45, .5, .3, .5, .5, .5, .35, .4, 0, .5].map(qv), e: 0, m: 5 };
const NO_ARMS = { a: [0, .5, .5, .5, .5, .5, .5].map(qv) }, NO_LEGS = { l: [0, .5, .5, .5, .5, .5, .5].map(qv) };
const NO_ANT = { t: [0, .5, .5, .5, .5, .5, .5, .5].map(qv) };
const rnd = (r, n) => Array.from({ length: n }, () => qv(r()));

function randomShape(r) {                    // most random bodies have one or two features, not all at once
  const s = rnd(r, NS), keys = Object.keys(FAMILY_GENES);
  const k = r() < .3 ? 0 : r() < .75 ? 1 : 2, on = new Set();
  while (on.size < k) on.add(keys[Math.floor(r() * keys.length)]);
  for (const key of keys) { const [i, t] = FAMILY_GENES[key]; s[i] = qv(on.has(key) ? t + (1 - t) * (.15 + .85 * r()) : r() * t * .9); }
  if (r() < .5) s[14] = qv(.3 + r() * .4);    // half of them straight
  s[12] = qv(r() * .8);
  return s;
}

function randomPart(p, r) {
  if (p === "shape") return { s: randomShape(r) };
  if (p === "face") return { f: rnd(r, NF), e: Math.floor(r() * NE), m: Math.floor(r() * 10) };
  if (p === "antennas") return { t: rnd(r, NT) };
  if (p === "arms") return { a: rnd(r, NL) };
  if (p === "legs") return { l: rnd(r, NL) };
  return { c: Math.floor(r() * PALETTE.length) };
}

function partOf(p, g) {
  if (p === "shape") return { s: g.s };
  if (p === "face") return { f: g.f, e: g.e, m: g.m };
  if (p === "antennas") return { t: g.t };
  if (p === "arms") return { a: g.a };
  if (p === "legs") return { l: g.l };
  return { c: g.c };
}

function mutatePart(p, v, r, sigma) {
  const mv = arr => arr.map(x => r() < .5 ? qv(x + gauss(r) * sigma) : x);
  if (p === "shape") return { s: mv(v.s) };
  if (p === "face") return { f: mv(v.f), e: r() < sigma * .8 ? Math.floor(r() * NE) : v.e, m: r() < sigma * .8 ? Math.floor(r() * 10) : v.m };
  if (p === "antennas") return { t: mv(v.t) };
  if (p === "arms") return { a: mv(v.a) };
  if (p === "legs") return { l: mv(v.l) };
  return { c: r() < sigma * 1.5 ? Math.floor(r() * PALETTE.length) : v.c };
}

function crossPart(p, a, b, r) {
  const mix = (x, y) => x.map((v, i) => r() < .5 ? v : y[i]);
  if (p === "shape") return { s: mix(a.s, b.s) };
  if (p === "face") return { f: mix(a.f, b.f), e: r() < .5 ? a.e : b.e, m: r() < .5 ? a.m : b.m };
  if (p === "antennas") return { t: mix(a.t, b.t) };
  if (p === "arms") return { a: mix(a.a, b.a) };
  if (p === "legs") return { l: mix(a.l, b.l) };
  return r() < .5 ? a : b;
}

const compose = (...parts) => Object.assign({}, ...parts);
const fitCache = new Map();                                // a blob is made only if its body traced well and its face (sockets too) fits
function goodBlob(g) {
  const B = body(g.s); if (!B.ok) return false;
  const key = hexOf(g.s) + hexOf(g.f) + g.e + "." + g.m;
  let v = fitCache.get(key); if (v === undefined) { v = placeFace(B, g).fit; fitCache.set(key, v); if (fitCache.size > 4000) fitCache.delete(fitCache.keys().next().value); }
  return v;
}

// ---------- what you like: one small model per part ----------
  const cache = new Map();
  const mixWhite = (c, k) => '#' + [1,3,5].map(i => { const v = parseInt(c.slice(i, i+2), 16); return Math.round(v + (255 - v) * k).toString(16).padStart(2,'0'); }).join('');
  function random(seed){
    const r = seeded(String(seed));
    for(let i = 0; i < 300; i++){ const g = compose(...PARTS.map(p => randomPart(p, r))); if(goodBlob(g) && render(g).ok) return genome(g); }
    return null;
  }
  function valid(line){ try{ parseGenome(line); return true; }catch(e){ return false; } }
  function tint(line){ try{ return mixWhite(PALETTE[parseGenome(line).c], .8); }catch(e){ return '#f0f0ee'; } }
  /* the creature on a soft tint of its color with its floor shadow, framed for a round avatar */
  function svg(line){
    if(cache.has(line)) return cache.get(line);
    let out = '';
    try{
      const g = parseGenome(line), R = render(g), B = body(g.s);
      const sw = B.maxX - B.minX, sh = B.maxY - B.minY, scx = (B.minX + B.maxX)/2;
      const side = Math.max(sw, sh) * 1.62, cy = (B.minY + B.maxY)/2 + sh*.04, x0 = scx - side/2, y0 = cy - side/2;
      const inner = R.creature.slice(R.creature.indexOf('>') + 1, R.creature.lastIndexOf('</svg>')).replace(/ id="[^"]*"/g, '');
      out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${F(x0)} ${F(y0)} ${F(side)} ${F(side)}"><rect x="${F(x0)}" y="${F(y0)}" width="${F(side)}" height="${F(side)}" fill="${tint(line)}"/>`
        + `<ellipse cx="${F(scx)}" cy="${F(B.maxY)}" rx="${F(sw*.42)}" ry="${F(sw*.1)}" fill="rgba(0,0,0,.14)"/>${inner}</svg>`;
    }catch(e){}
    cache.set(line, out); return out;
  }
  /* the pieces of a blob for the companion: each limb, the body, eyes and mouth, with the spot each one hangs from.
     room() and faceParts() are blober's own (eyes with whites get pupils that can look around) */
  function room(c, xs){
    const a = c.A.eyes; if(!a) return 4;
    const B = body(c.g.s), s = a.scale || 1;
    const r = Math.min(...xs.map(x => depthAt(B, a.x + x * s, a.y) / s)) / 1.2 - .6 / s;
    return Math.max(2.4, Math.min(r, xs.length > 1 ? Math.abs(xs[1] - xs[0]) * .45 : 99));
  }
  function faceParts(c){
    const f = c.g.f, z = f[0], gp = eyeGap(f, c.g.e), style = eyeDraw(c.g.e), col = PALETTE[c.g.c];
    let whites, xs, pr, max, always = true;
    if(style === 6){ const R = 5 + z * 4; whites = `<circle cx="0" cy="0" r="${F(R)}" fill="#fff"/>`; xs = [0]; pr = R * .56; max = R * .42; }
    else if(style === 9){ const rx = 3 + z * 2.5, ry = rx * 1.2; whites = [-gp, gp].map(x => `<ellipse cx="${F(x)}" cy="0" rx="${F(rx)}" ry="${F(ry)}" fill="#fff"/>`).join(""); xs = [-gp, gp]; pr = rx * .5; max = rx * .45; }
    else { const R = style === 1 ? 3.4 + z * 3.2 : Math.min(3.4 + z * 3.2, room(c, [-gp, gp]), socketR(c.g.e, f) / 1.15); whites = [-gp, gp].map(x => `<circle cx="${F(x)}" cy="0" r="${F(R)}" fill="#fff"/>`).join(""); xs = [-gp, gp]; pr = R * (style === 1 ? .56 : .46); max = R * .42; always = style === 1; }
    const pupil = `<circle cx="0" cy="0" r="${F(pr)}" fill="${INK}"/><circle cx="${F(-pr * .32)}" cy="${F(-pr * .36)}" r="${F(pr * .3)}" fill="#fff"/>`;
    const wide = clamp(room(c, xs) / (max / .42), 1, 1.15);
    return { always, xs, max, wide, svg: { "eyes-white": svgDoc("-50 -50 100 100", whites), pupil: svgDoc("-50 -50 100 100", pupil),
      ...(c.g.m ? { "mouth-o": paint(svgDoc("-50 -50 100 100", mouthSVG(2, f)), col) } : {}) } };
  }
  function parts(line){
    const g = parseGenome(line), R = render(g), A = Object.assign({}, R.anchors); if(A.mouth) A["mouth-o"] = A.mouth;
    const fp = faceParts({g, A}), pieces = {};
    for(const [k, v] of Object.entries(R.pieces)) if(!/^(skeleton|insides|bone-)/.test(k)) pieces[k] = v;
    return {pieces: Object.assign(pieces, fp.svg), A, eyes: fp, legs: isOn("legs", g), creature: R.creature, color: PALETTE[g.c]};
  }
  function color(line){ try{ return PALETTE[parseGenome(line).c]; }catch(e){ return '#999999'; } }
  return {random, valid, svg, parts, color};
})();
