"use client";
import { useEffect, useRef } from "react";
import L from "leaflet";
import { CategoryIcon } from "./CategoryIcon";
import { useT } from "./Lang";
import type { Place } from "@/lib/types";
import { CATEGORIES } from "@/lib/categories";
import { placeName } from "@/lib/i18n";

type Props = {
  center: { lat: number; lng: number };
  places: Place[];
  selected?: string | null;
  onSelect?: (id: string) => void;
  radiusKm?: number;
  zoom?: number;
  interactive?: boolean;
  onMoveEnd?: (c: { lat: number; lng: number }) => void;
};

const iconCache = new Map<string, L.DivIcon>();
/** Marker icons reuse the SVG that MapView renders into its hidden sprite (no react-dom/server in the bundle). */
function icon(p: Place, active: boolean, sprite: HTMLElement | null) {
  const key = p.category + active;
  if (!iconCache.has(key))
    iconCache.set(
      key,
      L.divIcon({
        className: "",
        html: `<div class="kojo-marker" data-active="${active}">${sprite?.querySelector(`[data-cat="${p.category}"]`)?.innerHTML ?? ""}</div>`,
        iconSize: [34, 34],
        iconAnchor: [5, 34],
      }),
    );
  return iconCache.get(key)!;
}

/** OpenStreetMap tiles with Kojo's category markers. */
export default function MapView({ center, places, selected, onSelect, radiusKm, zoom = 14, interactive = true, onMoveEnd }: Props) {
  const t = useT();
  const el = useRef<HTMLDivElement>(null);
  const sprite = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const circle = useRef<L.Circle | null>(null);
  const moveCb = useRef(onMoveEnd);
  moveCb.current = onMoveEnd;

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: interactive, scrollWheelZoom: interactive, dragging: interactive, attributionControl: true }).setView([center.lat, center.lng], zoom);
    // One host (OSM's current advice). CARTO's faster 512px tiles now need an API key, so OSM stays.
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    m.on("moveend", () => {
      const c = m.getCenter();
      moveCb.current?.({ lat: c.lat, lng: c.lng });
    });
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const c = m.getCenter();
    if (Math.abs(c.lat - center.lat) > 1e-4 || Math.abs(c.lng - center.lng) > 1e-4) m.setView([center.lat, center.lng], m.getZoom());
    circle.current?.remove();
    if (radiusKm) circle.current = L.circle([center.lat, center.lng], { radius: radiusKm * 1000, color: "#557568", weight: 1.5, fillOpacity: 0.04, dashArray: "4 6", interactive: false }).addTo(m);
  }, [center.lat, center.lng, radiusKm]);

  useEffect(() => {
    const g = layer.current;
    if (!g) return;
    g.clearLayers();
    for (const p of places) {
      const mk = L.marker([p.lat, p.lng], { icon: icon(p, p.id === selected, sprite.current), title: placeName(p, t.lang), keyboard: true, zIndexOffset: p.id === selected ? 1000 : 0 });
      mk.on("click", () => onSelect?.(p.id));
      mk.addTo(g);
    }
  }, [places, selected, onSelect, t.lang]);

  useEffect(() => {
    const p = places.find((x) => x.id === selected);
    if (p && map.current && !map.current.getBounds().pad(-0.15).contains([p.lat, p.lng])) map.current.panTo([p.lat, p.lng]);
  }, [selected, places]);

  return (
    <>
      <div ref={el} className="h-full w-full" role="application" aria-label={t("Map of places")} />
      <div ref={sprite} hidden aria-hidden="true">
        {CATEGORIES.map((c) => <span key={c.id} data-cat={c.id}><CategoryIcon id={c.id} width={17} height={17} /></span>)}
      </div>
    </>
  );
}
