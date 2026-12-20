export type CategoryId =
  | "cafe"
  | "restaurant"
  | "games"
  | "amusement"
  | "culture"
  | "outdoors"
  | "entertainment"
  | "gems";

/** A place as Kojo knows it. Every field comes from OpenStreetMap or Wikimedia; nothing is invented. */
export type Place = {
  id: string; // "node/123" | "way/45" | "relation/6"
  name: string;
  nameLocal?: string;
  category: CategoryId;
  kind: string; // raw OSM value, e.g. "cafe", "museum"
  lat: number;
  lng: number;
  address?: string;
  openingHours?: string;
  website?: string;
  phone?: string;
  cuisine?: string;
  wheelchair?: string; // yes | limited | no
  diet: { vegetarian?: string; vegan?: string; halal?: string };
  outdoorSeating?: boolean;
  description?: string;
  image?: { url: string; credit: string; page: string };
  wikidata?: string;
  commons?: string;
};

export type Prefs = {
  interests: CategoryId[];
  budget?: 1 | 2 | 3 | 4;
  distanceKm?: number;
  atmosphere: string[];
  when?: string; // ISO local datetime "2026-12-20T18:00"
  constraints: string[]; // vegetarian | vegan | halal | wheelchair | kids
  notes?: string;
  priorities?: ("place" | "mood" | "near" | "open")[]; // "what matters most", up to two; weights this member's own score
  from?: { lat: number; lng: number }; // where this member starts, rounded to ~500 m; only the server and this member see it
};

export type Rec = {
  place: Place;
  reason: string;
  reasonFa?: string;
  distanceKm: number;
};

export type AdventureStatus = "lobby" | "generating" | "voting" | "tiebreak" | "done";
