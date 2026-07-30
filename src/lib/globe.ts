import type { LatLng } from "../data/cityCoords";

/**
 * Orthographic globe maths.
 *
 * Orthographic is the projection that actually looks like a planet seen from
 * space: the far hemisphere is genuinely hidden rather than stretched, which
 * is what makes a long-haul arc read as going *around* something. That hiding
 * is the whole reason `project` reports visibility instead of just returning
 * coordinates, and why arcs have to be clipped point by point rather than
 * drawn as one path.
 *
 * No library. `d3-geo` is not installed and a world landmass dataset is tens
 * of kilobytes, so the sphere is drawn as a graticule instead. That is an
 * honest picture of what we know: we have city centres and nothing else.
 */

const DEG = Math.PI / 180;

export type Projected = {
  x: number;
  y: number;
  /** False when the point sits on the far side of the sphere. */
  visible: boolean;
  /** Depth toward the viewer, -1 far, 1 near. Useful for fading. */
  z: number;
};

/**
 * Project a lat/lng onto a circle of radius `r` centred at (cx, cy).
 * `rotLng` spins the globe, `rotLat` tilts it.
 */
export function project(
  p: LatLng,
  cx: number,
  cy: number,
  r: number,
  rotLng: number,
  rotLat: number,
): Projected {
  const lat = p.lat * DEG;
  const lng = (p.lng + rotLng) * DEG;
  const phi = rotLat * DEG;

  const cosLat = Math.cos(lat);
  // Unit sphere, x east, y north, z toward the viewer before tilt.
  const x0 = cosLat * Math.sin(lng);
  const y0 = Math.sin(lat);
  const z0 = cosLat * Math.cos(lng);

  // Tilt about the east-west axis.
  const y1 = y0 * Math.cos(phi) - z0 * Math.sin(phi);
  const z1 = y0 * Math.sin(phi) + z0 * Math.cos(phi);

  return {
    x: cx + x0 * r,
    // Canvas y grows downward, the globe's north does not.
    y: cy - y1 * r,
    visible: z1 >= 0,
    z: z1,
  };
}

/**
 * Points along the great circle between two coordinates: the path an aircraft
 * actually flies, which on a globe is the line that looks bent and on a flat
 * map is the line that looks wrong.
 *
 * Uses spherical linear interpolation. Antipodal-ish pairs have no unique
 * great circle, so those fall back to a straight interpolation rather than
 * dividing by a sine that has gone to zero.
 */
export function greatCircle(a: LatLng, b: LatLng, steps = 64): LatLng[] {
  const lat1 = a.lat * DEG;
  const lng1 = a.lng * DEG;
  const lat2 = b.lat * DEG;
  const lng2 = b.lng * DEG;

  const d =
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin((lat2 - lat1) / 2) ** 2 +
          Math.cos(lat1) * Math.cos(lat2) * Math.sin((lng2 - lng1) / 2) ** 2,
      ),
    );

  const out: LatLng[] = [];
  if (!Number.isFinite(d) || d < 1e-9) return [a, b];

  const sinD = Math.sin(d);
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    let A: number;
    let B: number;
    if (Math.abs(sinD) < 1e-9) {
      A = 1 - f;
      B = f;
    } else {
      A = Math.sin((1 - f) * d) / sinD;
      B = Math.sin(f * d) / sinD;
    }
    const x = A * Math.cos(lat1) * Math.cos(lng1) + B * Math.cos(lat2) * Math.cos(lng2);
    const y = A * Math.cos(lat1) * Math.sin(lng1) + B * Math.cos(lat2) * Math.sin(lng2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    out.push({
      lat: Math.atan2(z, Math.sqrt(x * x + y * y)) / DEG,
      lng: Math.atan2(y, x) / DEG,
    });
  }
  return out;
}

/** Great-circle distance in kilometres. Shown as a trip stat, never as a fare. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const lat1 = a.lat * DEG;
  const lat2 = b.lat * DEG;
  const dLat = lat2 - lat1;
  const dLng = (b.lng - a.lng) * DEG;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(h)));
}

/**
 * The rotation that brings a point to face the viewer. Used to spin the globe
 * to a city when the reader picks one, rather than making them drag for it.
 */
export function rotationFor(p: LatLng): { rotLng: number; rotLat: number } {
  // Longitude is negated to bring the point to the meridian facing us, but
  // latitude is not: `project` tilts by +phi, so cancelling a latitude means
  // tilting *to* it. Negating both looked symmetric and put Tokyo two thirds
  // of the way up the disc instead of at the centre.
  return { rotLng: -p.lng, rotLat: p.lat };
}

/** Shortest signed angular distance, so a spin never goes the long way round. */
export function shortestAngle(from: number, to: number): number {
  let d = (to - from) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}
