// Picks where to search so nobody's trip is much longer than anyone else's (idea from Sutopo et al., iCAST-ES 2023,
// improved from a plain midpoint to "keep the longest trip shortest"). No app imports, so tests run with plain Node.

export type Pt = { lat: number; lng: number };

/** Straight-line distance in km. */
export function haversineKm(a: Pt, b: Pt) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Start points are stored rounded to about 500 m, so an exact home address is never kept. */
export const roundPoint = (p: Pt): Pt => ({ lat: +(Math.round(p.lat / 0.005) * 0.005).toFixed(3), lng: +(Math.round(p.lng / 0.005) * 0.005).toFixed(3) });

/**
 * The point that keeps the longest trip shortest; ties go to the smaller total.
 * shortcut: straight-line distance; pass Neshan travel times as `cost` once Kojo runs from a server Neshan accepts (it refuses non-Iranian IPs).
 */
export function fairMeetingPoint(starts: Pt[], cost: (a: Pt, b: Pt) => number = haversineKm): Pt {
  if (starts.length <= 1) return starts[0];
  const judge = (c: Pt) => {
    const d = starts.map((s) => cost(s, c));
    return { c, worst: Math.max(...d), total: d.reduce((t, x) => t + x, 0) };
  };
  const better = (a: ReturnType<typeof judge>, b: ReturnType<typeof judge>) => (a.worst < b.worst - 1e-9 || (Math.abs(a.worst - b.worst) <= 1e-9 && a.total < b.total) ? a : b);
  const lats = starts.map((s) => s.lat), lngs = starts.map((s) => s.lng);
  let box = { lat0: Math.min(...lats), lat1: Math.max(...lats), lng0: Math.min(...lngs), lng1: Math.max(...lngs) };
  let best = judge({ lat: lats.reduce((t, x) => t + x, 0) / lats.length, lng: lngs.reduce((t, x) => t + x, 0) / lngs.length });
  // Coarse grid over the starts, then three finer grids around the best point so far.
  for (let pass = 0; pass < 4; pass++) {
    const N = 8;
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= N; j++)
        best = better(judge({ lat: box.lat0 + ((box.lat1 - box.lat0) * i) / N, lng: box.lng0 + ((box.lng1 - box.lng0) * j) / N }), best);
    const hLat = (box.lat1 - box.lat0) / N, hLng = (box.lng1 - box.lng0) / N;
    box = { lat0: best.c.lat - hLat, lat1: best.c.lat + hLat, lng0: best.c.lng - hLng, lng1: best.c.lng + hLng };
  }
  return best.c;
}
