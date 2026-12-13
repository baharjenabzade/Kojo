"use client";
import dynamic from "next/dynamic";
import type { Place } from "@/lib/types";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="h-full bg-sand" /> });

export function MiniMap({ place }: { place: Place }) {
  return <MapView center={place} places={[place]} selected={place.id} zoom={16} />;
}
