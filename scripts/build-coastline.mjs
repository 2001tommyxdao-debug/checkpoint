#!/usr/bin/env node
/**
 * Turns Natural Earth's 110m land outline into the smallest thing the globe
 * can draw, so the app carries no TopoJSON decoder and no mapping library.
 *
 *   node scripts/build-coastline.mjs /tmp/land110.json
 *
 * Source: Natural Earth, public domain, via the world-atlas package
 * (https://unpkg.com/world-atlas@2/land-110m.json). 110m is the coarsest
 * Natural Earth tier and is the right one here: the globe is roughly 300px
 * across, so a coastline finer than about ten kilometres is invisible detail
 * that every visitor would still download.
 *
 * Output is `src/data/coastline.json`: an array of rings, each a flat
 * [lng, lat, lng, lat, ...] array. Flat because an array of pairs doubles the
 * bracket count for no gain, and JSON brackets are most of the file.
 */

import { readFileSync, writeFileSync } from "node:fs";

const src = process.argv[2];
if (!src) {
  console.error("usage: node scripts/build-coastline.mjs <land-110m.json>");
  process.exit(1);
}

const topo = JSON.parse(readFileSync(src, "utf8"));
const { scale, translate } = topo.transform;

/** TopoJSON arcs are quantised and delta encoded; walk them back to degrees. */
function decodeArc(arc) {
  let x = 0;
  let y = 0;
  const out = [];
  for (const [dx, dy] of arc) {
    x += dx;
    y += dy;
    out.push([x * scale[0] + translate[0], y * scale[1] + translate[1]]);
  }
  return out;
}

const arcs = topo.arcs.map(decodeArc);

/** A negative index means "this arc, reversed", encoded as ~i. */
function ringFrom(indices) {
  const pts = [];
  for (const idx of indices) {
    const forward = idx >= 0;
    const arc = arcs[forward ? idx : ~idx];
    const seq = forward ? arc : [...arc].reverse();
    // Shared endpoints would otherwise be emitted twice at every join.
    for (let i = pts.length ? 1 : 0; i < seq.length; i++) pts.push(seq[i]);
  }
  return pts;
}

/**
 * Perpendicular-distance simplification. Run in degrees rather than projected
 * pixels, which is slightly wrong near the poles and entirely good enough for
 * a coastline drawn at this size.
 */
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;

  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop();
    let maxDist = 0;
    let index = -1;
    const [x1, y1] = points[first];
    const [x2, y2] = points[last];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const denom = Math.hypot(dx, dy) || 1;
    for (let i = first + 1; i < last; i++) {
      const [px, py] = points[i];
      const dist = Math.abs(dy * px - dx * py + x2 * y1 - y2 * x1) / denom;
      if (dist > maxDist) {
        maxDist = dist;
        index = i;
      }
    }
    if (index !== -1 && maxDist > tolerance) {
      keep[index] = 1;
      stack.push([first, index], [index, last]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/**
 * Douglas-Peucker is defined for an open polyline, and a closed ring breaks it:
 * the first and last points are the same, so the baseline chord has zero
 * length, every perpendicular distance collapses to nothing, and the whole
 * continent simplifies to two points. Every ring in the source is closed, so
 * the first run of this script emitted an empty file.
 *
 * The fix is the standard one: cut the ring at the point furthest from its
 * start, simplify the two halves as ordinary polylines, then sew it shut.
 */
function simplifyRing(points, tolerance) {
  const closed =
    points.length > 1 &&
    points[0][0] === points[points.length - 1][0] &&
    points[0][1] === points[points.length - 1][1];
  const pts = closed ? points.slice(0, -1) : points.slice();
  if (pts.length < 4) return points;

  let far = 0;
  let farDist = -1;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]);
    if (d > farDist) {
      farDist = d;
      far = i;
    }
  }
  const head = simplify(pts.slice(0, far + 1), tolerance);
  const tail = simplify(pts.slice(far), tolerance);
  const merged = [...head, ...tail.slice(1)];
  merged.push(merged[0]);
  return merged;
}

/** Rough spherical-excess-free area, only ever compared against itself. */
function areaOf(points) {
  let a = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    a += points[j][0] * points[i][1] - points[i][0] * points[j][1];
  }
  return Math.abs(a / 2);
}

const TOLERANCE = 0.35; // degrees
const MIN_AREA = 1.2; // square degrees, drops specks that render as one pixel

const rings = [];
let dropped = 0;
for (const geom of topo.objects.land.geometries) {
  const polygons = geom.type === "MultiPolygon" ? geom.arcs : [geom.arcs];
  for (const polygon of polygons) {
    // Ring zero is the outline; the rest are holes, which at this size are
    // lakes and are not worth the bytes.
    const ring = ringFrom(polygon[0]);
    if (areaOf(ring) < MIN_AREA) {
      dropped++;
      continue;
    }
    const thin = simplifyRing(ring, TOLERANCE);
    if (thin.length < 4) {
      dropped++;
      continue;
    }
    rings.push(thin.flatMap(([lng, lat]) => [Math.round(lng * 10) / 10, Math.round(lat * 10) / 10]));
  }
}

rings.sort((a, b) => b.length - a.length);
const out = `${JSON.stringify(rings)}\n`;
writeFileSync("src/data/coastline.json", out);

const points = rings.reduce((n, r) => n + r.length / 2, 0);
console.log(
  `${rings.length} rings, ${points.toLocaleString()} points, ${(out.length / 1024).toFixed(1)} KB` +
    ` (dropped ${dropped} specks, tolerance ${TOLERANCE} deg)`,
);
