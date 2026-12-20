// Builds Kojo's own place index from an OpenStreetMap extract, so searches stop depending on Overpass.
//   curl -L -o data/osm/iran-latest.osm.pbf https://download.geofabrik.de/asia/iran-latest.osm.pbf
//   node --experimental-strip-types scripts/build-places.mts [data/osm/iran-latest.osm.pbf]
// Writes the `places` table of TURSO_DATABASE_URL (with TURSO_AUTH_TOKEN) or the local data/kojo.db,
// and src/data/transit.json (metro and BRT stations, metro exits). Add --transit-only to skip the database.
// Data © OpenStreetMap contributors, ODbL. Re-run monthly to stay current.
import { createClient } from "@libsql/client";
import { openSync, readSync, fstatSync, closeSync, writeFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { toPlace, type OsmElement } from "../src/lib/osm-place.ts";

/** Covered cities: everything within `km` of the centre is imported. Keep in step with src/lib/cities.ts. */
const CITIES = [
  { id: "tehran", lat: 35.7006, lng: 51.4013, km: 35 },
  { id: "shiraz", lat: 29.6167, lng: 52.5428, km: 22 },
];

// ---- Minimal reader for the OSM PBF format (https://wiki.openstreetmap.org/wiki/PBF_Format) ----
// 64-bit ids fit in a double (< 2^53), so varints are read with arithmetic, not bit operations.
class Buf {
  pos = 0;
  b: Uint8Array;
  end: number;
  constructor(b: Uint8Array, end = b.length) { this.b = b; this.end = end; }
  varint() {
    let n = 0, mul = 1, x;
    do { x = this.b[this.pos++]; n += (x & 0x7f) * mul; mul *= 128; } while (x & 0x80);
    return n;
  }
  svarint() { const n = this.varint(); return n % 2 ? -(n + 1) / 2 : n / 2; }
  bytes() { const len = this.varint(); const s = this.pos; this.pos += len; return this.b.subarray(s, this.pos); }
  /** Calls fn(field, wireType) for each field; fn must consume the value or call skip. */
  fields(fn: (field: number, wire: number) => void) {
    while (this.pos < this.end) { const key = this.varint(); fn(Math.floor(key / 8), key & 7); }
  }
  skip(wire: number) {
    if (wire === 0) this.varint();
    else if (wire === 1) this.pos += 8;
    else if (wire === 2) { const len = this.varint(); this.pos += len; } // not `pos += varint()`: that reads pos before varint() moves it
    else if (wire === 5) this.pos += 4;
    else throw new Error("unsupported wire type " + wire);
  }
}
const packed = (b: Uint8Array, signed: boolean) => { const r = new Buf(b), out: number[] = []; while (r.pos < r.end) out.push(signed ? r.svarint() : r.varint()); return out; };
const sub = (b: Uint8Array) => new Buf(b);
const utf8 = new TextDecoder();

type Block = { strings: string[]; gran: number; latOff: number; lonOff: number; groups: Uint8Array[] };
function readBlock(raw: Uint8Array): Block {
  const r = sub(raw), blk: Block = { strings: [], gran: 100, latOff: 0, lonOff: 0, groups: [] };
  r.fields((f, w) => {
    if (f === 1 && w === 2) { const st = sub(r.bytes()); st.fields((g, w2) => (g === 1 && w2 === 2 ? blk.strings.push(utf8.decode(st.bytes())) : st.skip(w2))); }
    else if (f === 2 && w === 2) blk.groups.push(r.bytes());
    else if (f === 17) blk.gran = r.varint();
    else if (f === 19) blk.latOff = r.varint(); // int64, not zigzag; Geofabrik writes 0
    else if (f === 20) blk.lonOff = r.varint();
    else r.skip(w);
  });
  return blk;
}

/** Streams the file block by block (each blob is length-prefixed), inflating OSMData blobs. */
function* blocks(path: string) {
  const fd = openSync(path, "r"), size = fstatSync(fd).size;
  const read = (pos: number, len: number) => { const b = Buffer.alloc(len); readSync(fd, b, 0, len, pos); return b; };
  let pos = 0;
  try {
    while (pos < size) {
      const hlen = read(pos, 4).readUInt32BE(0); pos += 4;
      const hdr = sub(read(pos, hlen)); pos += hlen;
      let type = "", dsize = 0;
      hdr.fields((f, w) => (f === 1 ? (type = utf8.decode(hdr.bytes())) : f === 3 ? (dsize = hdr.varint()) : hdr.skip(w)));
      const blob = sub(read(pos, dsize)); pos += dsize;
      if (type !== "OSMData") continue;
      let data: Uint8Array | null = null;
      blob.fields((f, w) => (f === 1 ? (data = blob.bytes()) : f === 3 ? (data = inflateSync(blob.bytes())) : blob.skip(w)));
      if (!data) throw new Error("unsupported blob compression (only zlib/raw)");
      yield readBlock(data);
    }
  } finally { closeSync(fd); }
}

// ---- Import ----
const inCity = (lat: number, lng: number) => {
  for (const c of CITIES) {
    const dy = (lat - c.lat) * 111, dx = (lng - c.lng) * 111 * Math.cos((c.lat * Math.PI) / 180);
    if (dx * dx + dy * dy <= c.km * c.km) return c.id;
  }
  return null;
};
// Coordinates of nodes and way centres inside the cities, for ways and relations that come later in the file.
// Ids arrive in ascending order within each type, so appending keeps them sorted for binary search.
class Coords {
  ids: number[] = []; lat: number[] = []; lng: number[] = [];
  add(id: number, la: number, ln: number) { this.ids.push(id); this.lat.push(la); this.lng.push(ln); }
  get(id: number) {
    let lo = 0, hi = this.ids.length - 1;
    while (lo <= hi) { const m = (lo + hi) >> 1, v = this.ids[m]; if (v === id) return m; if (v < id) lo = m + 1; else hi = m - 1; }
    return -1;
  }
}
// Rough box around all cities, to skip nodes cheaply before the exact distance check.
const box = { lat0: Math.min(...CITIES.map((c) => c.lat - c.km / 111)) - 0.05, lat1: Math.max(...CITIES.map((c) => c.lat + c.km / 111)) + 0.05, lng0: Math.min(...CITIES.map((c) => c.lng - c.km / 80)) - 0.05, lng1: Math.max(...CITIES.map((c) => c.lng + c.km / 80)) + 0.05 };

const path = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "data/osm/iran-latest.osm.pbf";
const nodes = new Coords(), ways = new Coords();
const found = new Map<string, { city: string; el: OsmElement }>();
const tagsOf = (s: string[], keys: number[], vals: number[]) => { const t: Record<string, string> = {}; for (let i = 0; i < keys.length; i++) t[s[keys[i]]] = s[vals[i]]; return t; };
// Stations for the getting-there notes. BRT platforms are only tagged as bus stops, so "BRT" in the name marks them.
type Stop = { kind: "metro" | "brt" | "exit"; lat: number; lng: number; fa: string; en?: string; line?: string };
const stops = new Map<string, Stop>();
const r5 = (n: number) => Math.round(n * 1e5) / 1e5;
const transit = (el: OsmElement, la: number, ln: number) => {
  const t = el.tags ?? {}, fa = t["name:fa"] || t.name, en = t["name:en"];
  let s: Stop | null = null;
  if (t.railway === "station" && (t.station === "subway" || t.station === "light_rail"))
    s = { kind: "metro", lat: r5(la), lng: r5(ln), fa: fa.replace(/^ایستگاه\s+(مترو\s+)?/, ""), en: en?.replace(/\s+metro station$/i, "") };
  else if (t.highway === "bus_stop" && /\bBRT\b|تندرو/.test(`${en} ${t.name}`))
    s = { kind: "brt", lat: r5(la), lng: r5(ln), fa: fa.replace(/^ایستگاه\s+/, "").split(/\s+-\s+/)[0], en: en?.split(/\s+-\s+/)[0], line: en?.match(/BRT\s*(\d+)/)?.[1] };
  else if (t.railway === "subway_entrance") s = { kind: "exit", lat: r5(la), lng: r5(ln), fa, en };
  if (s) stops.set(`${el.type}/${el.id}`, s);
};
const keep = (el: OsmElement, la: number, ln: number) => {
  const city = inCity(la, ln);
  if (!city) return;
  transit(el, la, ln);
  if (toPlace(el)) found.set(`${el.type}/${el.id}`, { city, el });
};
const t0 = Date.now();
let nBlocks = 0;
for (const blk of blocks(path)) {
  if (++nBlocks % 500 === 0) console.log(`  ${nBlocks} blocks, ${nodes.ids.length} city nodes, ${ways.ids.length} city ways, ${found.size} places, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const S = blk.strings, deg = (v: number, off: number) => 1e-9 * (off + blk.gran * v);
  for (const g of blk.groups) {
    const r = sub(g);
    r.fields((f, w) => {
      if (f === 2 && w === 2) { // DenseNodes
        const d = sub(r.bytes());
        let ids: number[] = [], lats: number[] = [], lons: number[] = [], kv: number[] = [];
        d.fields((h, w2) => (h === 1 ? (ids = packed(d.bytes(), true)) : h === 8 ? (lats = packed(d.bytes(), true)) : h === 9 ? (lons = packed(d.bytes(), true)) : h === 10 ? (kv = packed(d.bytes(), false)) : d.skip(w2)));
        let id = 0, la = 0, lo = 0, k = 0;
        for (let i = 0; i < ids.length; i++) {
          id += ids[i]; la += lats[i]; lo += lons[i];
          const lat = deg(la, blk.latOff), lng = deg(lo, blk.lonOff);
          let tags: Record<string, string> | null = null;
          if (kv.length) { while (kv[k] !== 0) { (tags ??= {})[S[kv[k]]] = S[kv[k + 1]]; k += 2; } k++; }
          if (lat < box.lat0 || lat > box.lat1 || lng < box.lng0 || lng > box.lng1) continue;
          nodes.add(id, lat, lng);
          if (tags?.name) keep({ type: "node", id, lat, lon: lng, tags }, lat, lng);
        }
      } else if (f === 3 && w === 2) { // Way
        const wr = sub(r.bytes());
        let id = 0, keys: number[] = [], vals: number[] = [], refs: number[] = [];
        wr.fields((h, w2) => (h === 1 ? (id = wr.varint()) : h === 2 ? (keys = packed(wr.bytes(), false)) : h === 3 ? (vals = packed(wr.bytes(), false)) : h === 8 ? (refs = packed(wr.bytes(), true)) : wr.skip(w2)));
        let ref = 0, la0 = 90, la1 = -90, lo0 = 180, lo1 = -180, hit = 0;
        for (const dr of refs) { ref += dr; const i = nodes.get(ref); if (i < 0) continue; hit++; la0 = Math.min(la0, nodes.lat[i]); la1 = Math.max(la1, nodes.lat[i]); lo0 = Math.min(lo0, nodes.lng[i]); lo1 = Math.max(lo1, nodes.lng[i]); }
        if (!hit) return;
        const lat = (la0 + la1) / 2, lng = (lo0 + lo1) / 2; // bounding-box centre, like Overpass "out center"
        ways.add(id, lat, lng);
        if (keys.length) { const tags = tagsOf(S, keys, vals); if (tags.name) keep({ type: "way", id, center: { lat, lon: lng }, tags }, lat, lng); }
      } else if (f === 4 && w === 2) { // Relation
        const rr = sub(r.bytes());
        let id = 0, keys: number[] = [], vals: number[] = [], mem: number[] = [], types: number[] = [];
        rr.fields((h, w2) => (h === 1 ? (id = rr.varint()) : h === 2 ? (keys = packed(rr.bytes(), false)) : h === 3 ? (vals = packed(rr.bytes(), false)) : h === 9 ? (mem = packed(rr.bytes(), true)) : h === 10 ? (types = packed(rr.bytes(), false)) : rr.skip(w2)));
        if (!keys.length) return;
        const tags = tagsOf(S, keys, vals);
        if (!tags.name) return;
        let m = 0, la = 0, lo = 0, n = 0;
        for (let i = 0; i < mem.length; i++) { m += mem[i]; if (types[i] !== 1) continue; const j = ways.get(m); if (j >= 0) { la += ways.lat[j]; lo += ways.lng[j]; n++; } }
        if (n) keep({ type: "relation", id, center: { lat: la / n, lon: lo / n }, tags }, la / n, lo / n);
      } else r.skip(w);
    });
  }
}
console.log(`Read ${nBlocks} blocks in ${((Date.now() - t0) / 1000).toFixed(0)} s: ${found.size} places, ${stops.size} stations and exits.`);
writeFileSync("src/data/transit.json", JSON.stringify([...stops.values()]) + "\n");
if (process.argv.includes("--transit-only")) process.exit(0);

const db = createClient({ url: process.env.TURSO_DATABASE_URL || "file:data/kojo.db", authToken: process.env.TURSO_AUTH_TOKEN });
await db.executeMultiple(`
  CREATE TABLE IF NOT EXISTS places (id TEXT PRIMARY KEY, city TEXT NOT NULL, category TEXT NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL, json TEXT NOT NULL, updated_at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS places_by_city ON places (city, lat, lng);`);
const now = Date.now();
const rows = [...found.values()].map(({ city, el }) => ({ city, p: toPlace(el)! }));
for (const c of CITIES) {
  const mine = rows.filter((r) => r.city === c.id);
  const stmts = [{ sql: "DELETE FROM places WHERE city = ?", args: [c.id] }, ...mine.map(({ p }) => ({ sql: "INSERT OR REPLACE INTO places (id, city, category, lat, lng, json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)", args: [p.id, c.id, p.category, p.lat, p.lng, JSON.stringify(p), now] }))];
  // One transaction per city, so a failed import leaves the old places in place; sent in chunks for remote databases.
  const tx = await db.transaction("write");
  try {
    for (let i = 0; i < stmts.length; i += 1000) await tx.batch(stmts.slice(i, i + 1000));
    await tx.commit();
  } finally {
    tx.close();
  }
  const byCat: Record<string, number> = {};
  for (const { p } of mine) byCat[p.category] = (byCat[p.category] ?? 0) + 1;
  console.log(`${c.id}: ${mine.length} places (${Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ")})`);
}
