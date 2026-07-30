#!/usr/bin/env bun
/**
 * The globe draws a real planet or it draws a lie. These checks are the ones
 * that catch a projection that looks plausible and is wrong: a city in the
 * wrong hemisphere, an arc that cuts through the sphere instead of over it, a
 * far-side point drawn as if it were visible.
 *
 * Run: npx esbuild scripts/verify-globe.ts --bundle --platform=node \
 *        --format=esm --alias:@=./src --outfile=/tmp/vg.mjs && node /tmp/vg.mjs
 */

import { CITY_COORDS, cityCoords } from "../src/data/cityCoords";
import { project, greatCircle, distanceKm, rotationFor, shortestAngle } from "../src/lib/globe";
import { hasCityPlaces } from "../src/data/places/registry";
import { mapsUrl, mapsQuery } from "../src/lib/mapsLink";
import coastline from "../src/data/coastline.json";

const line = (s = "") => console.log(s);
let failures = 0;
function check(label: string, ok: boolean, detail = "") {
  if (!ok) failures++;
  line(`${ok ? "  ok  " : "  FAIL"} ${label}${detail ? "  " + detail : ""}`);
}

/* ------------------------------------------------------------------ */
line("=== 1. EVERY RESEARCHED CITY CAN BE PLACED ===");
{
  // A city with places but no coordinate would be a dot the globe cannot draw.
  const cities = Object.keys(CITY_COORDS);
  const missing: string[] = [];
  for (const c of cities) if (!hasCityPlaces(c) && !cityCoords(c)) missing.push(c);
  line(`  ${cities.length} cities in the coordinate table`);

  // The reverse is the one that matters: places without coords.
  const placeCities = [
    "atlanta","austin","bali","bangkok","barcelona","beijing","boston","busan","chicago",
    "da nang","dallas","denver","hanoi","ho chi minh city","honolulu","houston","kansas city",
    "kyoto","las vegas","lisbon","london","los angeles","mexico city","miami","minneapolis",
    "nashville","new orleans","new york","osaka","paris","phoenix","portland","rome",
    "san antonio","san diego","san francisco","seattle","seoul","shanghai","tokyo",
    "washington, d.c.",
  ];
  const noCoord = placeCities.filter((c) => !cityCoords(c));
  for (const c of noCoord) line(`      ${c} has places but no coordinate`);
  check("every city with a places file can be drawn", noCoord.length === 0, `${noCoord.length} missing`);
}

/* ------------------------------------------------------------------ */
line();
line("=== 2. COORDINATES LAND IN THE RIGHT PLACE ===");
{
  // Spot checks against known hemispheres and rough positions. A transposed
  // lat/lng is the classic bug and it puts Tokyo in the Indian Ocean.
  const cases: [string, (p: { lat: number; lng: number }) => boolean, string][] = [
    ["tokyo", (p) => p.lat > 30 && p.lat < 40 && p.lng > 130 && p.lng < 145, "east Asia"],
    ["new york", (p) => p.lat > 35 && p.lat < 45 && p.lng < -70 && p.lng > -80, "US east coast"],
    ["london", (p) => p.lat > 48 && p.lat < 55 && Math.abs(p.lng) < 5, "near the meridian"],
    ["bali", (p) => p.lat < 0 && p.lng > 110 && p.lng < 120, "southern hemisphere"],
    ["mexico city", (p) => p.lat > 15 && p.lat < 25 && p.lng < -95, "central Mexico"],
    ["seoul", (p) => p.lat > 33 && p.lat < 40 && p.lng > 124 && p.lng < 130, "Korea"],
    ["lisbon", (p) => p.lat > 36 && p.lat < 41 && p.lng < -7, "Iberian west coast"],
  ];
  for (const [city, ok, where] of cases) {
    const p = cityCoords(city)!;
    check(`${city} sits in ${where}`, !!p && ok(p), p ? `${p.lat}, ${p.lng}` : "missing");
  }
  const bad = Object.entries(CITY_COORDS).filter(
    ([, p]) => Math.abs(p.lat) > 90 || Math.abs(p.lng) > 180,
  );
  check("no coordinate is out of range", bad.length === 0, bad.map(([c]) => c).join(", "));
}

/* ------------------------------------------------------------------ */
line();
line("=== 3. THE PROJECTION HIDES THE FAR SIDE ===");
{
  const tokyo = cityCoords("tokyo")!;
  const lisbon = cityCoords("lisbon")!;
  // Spin Tokyo to face us; Lisbon is then most of a world away and must hide.
  const { rotLng, rotLat } = rotationFor(tokyo);
  const pT = project(tokyo, 200, 200, 150, rotLng, rotLat);
  const pL = project(lisbon, 200, 200, 150, rotLng, rotLat);
  line(`  facing Tokyo: tokyo visible=${pT.visible} z=${pT.z.toFixed(2)}, lisbon visible=${pL.visible} z=${pL.z.toFixed(2)}`);
  check("the city we face is visible", pT.visible);
  check("it sits dead centre", Math.abs(pT.x - 200) < 1 && Math.abs(pT.y - 200) < 1, `${pT.x.toFixed(1)}, ${pT.y.toFixed(1)}`);
  check("the far side is hidden", !pL.visible);

  // Every projected point must stay inside the disc.
  let outside = 0;
  for (const p of Object.values(CITY_COORDS)) {
    const q = project(p, 200, 200, 150, 40, -10);
    if (Math.hypot(q.x - 200, q.y - 200) > 150.001) outside++;
  }
  check("no city projects outside the sphere", outside === 0, `${outside} escaped`);
}

/* ------------------------------------------------------------------ */
line();
line("=== 4. ARCS FOLLOW A GREAT CIRCLE ===");
{
  const msp = cityCoords("minneapolis")!;
  const tokyo = cityCoords("tokyo")!;
  const arc = greatCircle(msp, tokyo, 64);
  check("the arc has the requested resolution", arc.length === 65, `${arc.length} points`);
  check("it starts where it should", Math.abs(arc[0].lat - msp.lat) < 0.01 && Math.abs(arc[0].lng - msp.lng) < 0.01);
  check("it ends where it should", Math.abs(arc[64].lat - tokyo.lat) < 0.01 && Math.abs(arc[64].lng - tokyo.lng) < 0.01);

  // The real signal: a Minneapolis to Tokyo great circle goes far north, well
  // above either endpoint. A straight line on a flat map would not.
  const maxLat = Math.max(...arc.map((p) => p.lat));
  line(`  MSP(${msp.lat}) to Tokyo(${tokyo.lat}) peaks at lat ${maxLat.toFixed(1)}`);
  check("the polar route arcs north of both ends", maxLat > Math.max(msp.lat, tokyo.lat) + 5, `peak ${maxLat.toFixed(1)}`);

  // Distance sanity: MSP to Tokyo is roughly 9,500 km.
  const d = distanceKm(msp, tokyo);
  line(`  distance ${d.toLocaleString()} km`);
  check("distance is in the right ballpark", d > 8500 && d < 10500, `${d} km`);
  check("London to Paris is short", distanceKm(cityCoords("london")!, cityCoords("paris")!) < 400);
  check("distance is symmetric", distanceKm(msp, tokyo) === distanceKm(tokyo, msp));

  // Identical endpoints must not divide by zero.
  const degenerate = greatCircle(tokyo, tokyo, 32);
  check("a zero-length arc does not blow up", degenerate.every((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng)));

  // Near-antipodal pair: no unique great circle, must still be finite.
  const anti = greatCircle({ lat: 10, lng: 0 }, { lat: -10, lng: 180 }, 32);
  check("a near-antipodal arc stays finite", anti.every((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng)));
}

/* ------------------------------------------------------------------ */
line();
line("=== 5. SPINNING TAKES THE SHORT WAY ===");
{
  check("170 to -170 crosses the date line", Math.abs(shortestAngle(170, -170) - 20) < 0.001, String(shortestAngle(170, -170)));
  check("-170 to 170 goes back the other way", Math.abs(shortestAngle(-170, 170) + 20) < 0.001, String(shortestAngle(-170, 170)));
  check("no movement is zero", shortestAngle(45, 45) === 0);
  check("a half turn stays bounded", Math.abs(shortestAngle(0, 179)) <= 180);
}

/* ------------------------------------------------------------------ */
line();
line("=== 6. MAP LINKS ARE SPECIFIC AND SAFE ===");
{
  const u = mapsUrl("Ichiwa", "Kita-ku, east approach to Imamiya Shrine", "Kyoto");
  line(`  ${u}`);
  check("no API key travels in the link", !/key=|apikey/i.test(u));
  check("it is the documented universal endpoint", u.startsWith("https://www.google.com/maps/search/?api=1&query="));
  check("the query is encoded", !/[ ,]/.test(u.split("query=")[1]));
  check("the area is included to disambiguate", mapsQuery("Ichiwa", "Kita-ku", "Kyoto").includes("Kita-ku"));
  // A name with an ampersand or a slash must not break the URL.
  const messy = mapsUrl("Bar & Grill / Annex", "Soho", "London");
  check("punctuation survives encoding", messy.includes("%26") && !messy.includes(" "));
}

/* ------------------------------------------------------------------ */
line();
line("=== 7. THE COASTLINE IS DRAWABLE ===");
{
  const rings = coastline as unknown as number[][];
  const points = rings.reduce((n, r) => n + r.length / 2, 0);
  const bytes = JSON.stringify(rings).length;
  line(`  ${rings.length} rings, ${points.toLocaleString()} points, ${(bytes / 1024).toFixed(1)} KB`);

  check("there is land at all", rings.length > 20, `${rings.length} rings`);
  // The first build produced an empty file: Douglas-Peucker collapses a closed
  // ring to two points, because its baseline chord has zero length.
  check("no ring collapsed to a line", rings.every((r) => r.length >= 8));
  check("every ring is whole pairs", rings.every((r) => r.length % 2 === 0));

  let lngMin = 999, lngMax = -999, latMin = 999, latMax = -999, bad = 0;
  for (const r of rings) {
    for (let i = 0; i < r.length; i += 2) {
      const lng = r[i];
      const lat = r[i + 1];
      if (!Number.isFinite(lng) || !Number.isFinite(lat)) bad++;
      if (Math.abs(lng) > 180.001 || Math.abs(lat) > 90.001) bad++;
      lngMin = Math.min(lngMin, lng); lngMax = Math.max(lngMax, lng);
      latMin = Math.min(latMin, lat); latMax = Math.max(latMax, lat);
    }
  }
  line(`  lng ${lngMin} to ${lngMax}, lat ${latMin} to ${latMax}`);
  check("every coordinate is in range", bad === 0, `${bad} bad`);
  check("it spans the whole planet", lngMin <= -179 && lngMax >= 179 && latMin < -50 && latMax > 70);

  // Cheap enough to ship, since it loads only when a globe appears.
  check("it stays small enough to lazy-load", bytes < 60_000, `${(bytes / 1024).toFixed(1)} KB`);

  // Land should actually sit under the cities we place on it.
  const inRing = (ring: number[], lng: number, lat: number) => {
    let inside = false;
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const xi = ring[i], yi = ring[i + 1], xj = ring[j], yj = ring[j + 1];
      if (Math.abs(xi - xj) > 180) continue; // skip antimeridian seams
      if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  const onLand = ["paris", "chicago", "beijing", "rome"].filter((c) => {
    const p = cityCoords(c)!;
    return rings.some((r) => inRing(r, p.lng, p.lat));
  });
  line(`  inland cities landing on a landmass: ${onLand.join(", ") || "none"}`);
  check("the outline actually covers the continents", onLand.length >= 3, `${onLand.length} of 4`);
}

line();
line(failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
