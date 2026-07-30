/**
 * Links out to a map instead of embedding one.
 *
 * An embedded map would need an API key, a billing account, and a coordinate
 * for every entry, and storing those coordinates is the exact obligation that
 * owning this dataset was meant to avoid: Google permits caching a place_id
 * indefinitely and lat/lng for thirty days, and nothing else.
 *
 * A search link needs none of that, and it is also the better answer. Our file
 * says which six of eighty and why, and openly stamps that hours and prices
 * were not checked. The map has the part we deliberately do not keep: where
 * exactly, whether it is open right now, how to walk there. Sending the reader
 * across at that boundary is the honest division of labour rather than a
 * shortcut.
 *
 * Universal cross-platform URL, documented by Google, no key required. On a
 * phone it opens the Maps app; on a desktop, the web map.
 */

/** A query specific enough to land on the right place, not a same-named one. */
export function mapsQuery(name: string, area: string, city: string): string {
  // Area first because it disambiguates: "Ichiwa, Kita-ku, Kyoto" finds the
  // shrine-approach shop, "Ichiwa" alone finds a dozen unrelated businesses.
  return [name, area, city].filter(Boolean).join(", ");
}

export function mapsUrl(name: string, area: string, city: string): string {
  const q = encodeURIComponent(mapsQuery(name, area, city));
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

/** The whole neighbourhood rather than one address, for a day's anchor area. */
export function areaMapsUrl(area: string, city: string): string {
  const q = encodeURIComponent([area, city].filter(Boolean).join(", "));
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}
