import OpeningHours from "opening_hours";

/** true / false when OSM opening_hours is parseable, undefined when unknown. */
export function isOpenAt(p: { openingHours?: string; lat: number; lng: number }, at: Date): boolean | undefined {
  if (!p.openingHours) return undefined;
  try {
    const oh = new OpeningHours(p.openingHours, { lat: p.lat, lon: p.lng, address: { country_code: "ir", state: "" } } as unknown as ConstructorParameters<typeof OpeningHours>[1]);
    return oh.getState(at);
  } catch {
    return undefined;
  }
}
