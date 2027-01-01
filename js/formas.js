// The blober engine draws a creature from a word. Here its body becomes N points, so it can stretch into a card.
"use strict";

const N = 140;
const cache = new Map();

/** Body outline and eyes for a seed, centered, 1 unit = the width of the blob. */
function shape(seed) {
  if (cache.has(seed)) return cache.get(seed);
  const P = Blobs.parts(Plain.genome(Blobs.random(seed), 11));
  const n = P.creature
    .match(/<g id="body"><path d="([^"]+)"/)[1]
    .match(/-?\d+(?:\.\d+)?/g)
    .map(Number);
  let p = [[n[0], n[1]]];
  for (let i = 2; i + 5 < n.length; i += 6) p.push([n[i + 4], n[i + 5]]);
  p = p.slice(0, N);
  const xs = p.map((q) => q[0]),
    ys = p.map((q) => q[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2,
    cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  p = p.map(([x, y]) => [(x - cx) / 72, (y - cy) / 72]);
  const area = p.reduce((s, a, i) => {
    const b = p[(i + 1) % N];
    return s + a[0] * b[1] - b[0] * a[1];
  }, 0);
  if (area < 0) p.reverse(); // always clockwise...
  let k = 0;
  p.forEach((q, i) => {
    if (q[1] < 0 && (p[k][1] >= 0 || Math.abs(q[0]) < Math.abs(p[k][0]))) k = i;
  });
  p = [...p.slice(k), ...p.slice(0, k)]; // ...from the top center, like roundRect
  const eyes = [...P.pieces.eyes.matchAll(/cx="([-\d.]+)" cy="[-\d.]+" r="([\d.]+)"/g)],
    e = P.A.eyes,
    s = e.scale || 1;
  const out = {
    p,
    top: -Math.min(...p.map((q) => q[1])),
    bottom: Math.max(...p.map((q) => q[1])),
    eyes: eyes
      .map((m) => [(e.x + m[1] * s - cx) / 72, (e.y - cy) / 72, Math.max((m[2] * s) / 72, 0.042)])
      .sort((a, b) => a[0] - b[0]),
  };
  cache.set(seed, out);
  return out;
}

/** The same number of points on a rounded rectangle, clockwise from the top center. */
function roundRect(w, h, r) {
  const a = w - 2 * r,
    b = h - 2 * r,
    q = (Math.PI * r) / 2,
    L = 2 * a + 2 * b + 4 * q;
  const corner = (cx, cy, f) => [cx + Math.cos(f) * r, cy + Math.sin(f) * r];
  const parts = [
    [a, (u) => [-a / 2 + u, -h / 2]],
    [q, (u) => corner(a / 2, -b / 2, -Math.PI / 2 + u / r)],
    [b, (u) => [w / 2, -b / 2 + u]],
    [q, (u) => corner(a / 2, b / 2, u / r)],
    [a, (u) => [a / 2 - u, h / 2]],
    [q, (u) => corner(-a / 2, b / 2, Math.PI / 2 + u / r)],
    [b, (u) => [-w / 2, b / 2 - u]],
    [q, (u) => corner(-a / 2, -b / 2, Math.PI + u / r)],
  ];
  return Array.from({ length: N }, (_, i) => {
    let t = ((L * i) / N + a / 2) % L;
    for (const [len, at] of parts) {
      if (t <= len) return at(t);
      t -= len;
    }
    return parts[0][1](0);
  });
}

/** A smooth closed path through the points. */
function curve(p) {
  const n = p.length,
    F = (v) => v.toFixed(4);
  let d = `M${F(p[0][0])} ${F(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n],
      b = p[i],
      c = p[(i + 1) % n],
      e = p[(i + 2) % n];
    d += `C${F(b[0] + (c[0] - a[0]) / 6)} ${F(b[1] + (c[1] - a[1]) / 6)} ${F(c[0] - (e[0] - b[0]) / 6)} ${F(c[1] - (e[1] - b[1]) / 6)} ${F(c[0])} ${F(c[1])}`;
  }
  return d + "Z";
}
