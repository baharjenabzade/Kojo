import type { CategoryId } from "./types";

const GRID = 0.005; // ~500 m: nearby searches share one cached area
const SMALL_AREA_KM = 5; // up to here, one query fetches every category

/** Snaps a place search to a shared cache area: grid-aligned centre, radius padded to cover the snap. */
export function searchArea(lat: number, lng: number, radiusKm: number, categories: CategoryId[] = []) {
  const r = Math.min(Math.max(radiusKm, 0.5), 15);
  const snap = (v: number) => (Math.round(v / GRID) * GRID).toFixed(3);
  // Half a grid cell diagonally is under 0.4 km, so the padded circle always covers the asked-for one.
  // Small radii share steps (2 and 5 km), so a 1 km search reuses the 2 km area.
  const step = r <= 2 ? 2 : r <= SMALL_AREA_KM ? SMALL_AREA_KM : r;
  const radiusM = Math.round((step + 0.4) * 1000);
  // a2: areas cached before fast food joined the Food category are fetched again.
  const ids = r <= SMALL_AREA_KM ? [] : [...categories].sort();
  return { lat: snap(lat), lng: snap(lng), radiusM, ids, key: `a2:${snap(lat)},${snap(lng)},${radiusM},${ids.join("+") || "all"}` };
}
