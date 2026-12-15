/** Cities Kojo covers. Places come live from OpenStreetMap around each centre. Names are translated through the dictionary. */
export const CITIES = [
  { id: "tehran", name: "Tehran", lat: 35.7006, lng: 51.4013, example: "Tajrish" },
  { id: "shiraz", name: "Shiraz", lat: 29.6167, lng: 52.5428, example: "Zand Boulevard" },
] as const;

export type City = (typeof CITIES)[number];
export type CityId = City["id"];
export const CITY_COOKIE = "kojo_city";

export const cityById = (id?: string | null): City => CITIES.find((c) => c.id === id) ?? CITIES[0];

/** The covered city closest to a point (cities are far apart, so plain degrees are enough). */
export const nearestCity = (lat: number, lng: number): City =>
  CITIES.reduce((best, c) => (Math.hypot(c.lat - lat, c.lng - lng) < Math.hypot(best.lat - lat, best.lng - lng) ? c : best));
