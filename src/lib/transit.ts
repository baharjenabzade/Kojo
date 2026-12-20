// Getting-there notes from Kojo's own copy of the map: the nearest metro and BRT station, and the metro exit nearest the place.
// src/data/transit.json is written by scripts/build-places.mts from the OpenStreetMap extract.
import { haversineKm, type Pt } from "./meeting.ts";
import STOPS from "../data/transit.json" with { type: "json" };

export type Stop = { kind: "metro" | "brt" | "exit"; lat: number; lng: number; fa: string; en?: string; line?: string };
export type Near = { stop: Stop; m: number };

const nearest = (p: Pt, kind: Stop["kind"], maxM: number, stops: Stop[]): Near | undefined => {
  let best: Near | undefined;
  for (const s of stops) {
    if (s.kind !== kind) continue;
    const m = haversineKm(p, s) * 1000;
    if (m <= maxM && (!best || m < best.m)) best = { stop: s, m };
  }
  return best;
};

/**
 * Nearest metro (within 1.5 km) and BRT stop (within 1 km), straight-line, rounded to 50 m.
 * The exit is the metro exit nearest the place, only when it sits by that station.
 */
export function gettingThere(p: Pt, stops = STOPS as Stop[]) {
  const metro = nearest(p, "metro", 1500, stops);
  const brt = nearest(p, "brt", 1000, stops);
  const exit = metro && nearest(p, "exit", 1500, stops);
  const round = (n?: Near) => n && { ...n, m: Math.max(50, Math.round(n.m / 50) * 50) };
  return {
    metro: round(metro),
    brt: round(brt),
    exit: exit && metro && haversineKm(exit.stop, metro.stop) <= 0.25 ? exit.stop : undefined,
  };
}
