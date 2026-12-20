import type { CategoryId } from "./types";

export type Category = {
  id: CategoryId;
  label: string;
  short: string;
  /** Overpass filters, each a `nwr[...]` clause body. */
  osm: string[];
};

export const CATEGORIES: Category[] = [
  { id: "cafe", label: "Cafés & brunch", short: "Cafés", osm: ['["amenity"="cafe"]'] },
  { id: "restaurant", label: "Restaurants", short: "Food", osm: ['["amenity"="restaurant"]', '["amenity"="fast_food"]'] },
  {
    id: "games",
    label: "Board games & play",
    short: "Games",
    osm: [
      '["shop"="games"]',
      '["leisure"="amusement_arcade"]',
      '["leisure"="escape_game"]',
      '["amenity"="cafe"]["name"~"board|game|بازی|بردگیم",i]',
    ],
  },
  {
    id: "amusement",
    label: "Amusement parks",
    short: "Parks & rides",
    osm: ['["tourism"="theme_park"]', '["leisure"="water_park"]', '["tourism"="zoo"]', '["tourism"="aquarium"]'],
  },
  {
    id: "culture",
    label: "Arts & culture",
    short: "Culture",
    osm: ['["tourism"="museum"]', '["tourism"="gallery"]', '["amenity"="arts_centre"]', '["amenity"="theatre"]'],
  },
  {
    id: "outdoors",
    label: "Parks & outdoors",
    short: "Outdoors",
    osm: ['["leisure"="park"]["name"]', '["leisure"="garden"]["name"]', '["leisure"="nature_reserve"]'],
  },
  {
    id: "entertainment",
    label: "Entertainment",
    short: "Fun",
    osm: ['["amenity"="cinema"]', '["leisure"="bowling_alley"]', '["leisure"="sports_centre"]["sport"~"bowling|climbing|karting"]'],
  },
  {
    id: "gems",
    label: "Hidden gems",
    short: "Gems",
    osm: ['["tourism"="attraction"]', '["tourism"="viewpoint"]', '["historic"~"castle|monument|building|palace"]'],
  },
];

/** Who's going: an optional chip on a new plan that steers suggestions toward kinds of place that suit the outing. */
export const OCCASIONS: { id: string; label: string; fits: CategoryId[] }[] = [
  { id: "friends", label: "With friends", fits: ["games", "entertainment", "amusement", "restaurant", "cafe"] },
  { id: "couple", label: "Just the two of us", fits: ["cafe", "restaurant", "culture", "outdoors"] },
  { id: "family", label: "With family", fits: ["outdoors", "amusement", "culture", "restaurant"] },
  { id: "team", label: "With colleagues", fits: ["restaurant", "games", "amusement", "cafe"] },
];

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<CategoryId, Category>;

/** Map raw OSM tags to a Kojo category. First match wins, so order matters. */
export function categorize(tags: Record<string, string>): { category: CategoryId; kind: string } | null {
  const t = tags;
  const name = (t.name || "") + " " + (t["name:en"] || "");
  // Private or official grounds (embassies, offices, ministries) are not places to visit.
  if (t.office || t.diplomatic || t.amenity === "embassy" || t.access === "private" || t.access === "no") return null;
  if (t.shop === "games" || t.leisure === "amusement_arcade" || t.leisure === "escape_game")
    return { category: "games", kind: t.shop || t.leisure };
  if (t.amenity === "cafe" && /board|game|بازی|بردگیم/i.test(name)) return { category: "games", kind: "board game café" };
  if (t.amenity === "cafe") return { category: "cafe", kind: "café" };
  if (t.amenity === "fast_food") return { category: "restaurant", kind: "fast food" };
  if (t.amenity === "restaurant") return { category: "restaurant", kind: t.cuisine ? `${t.cuisine.split(";")[0].replace(/_/g, " ")} restaurant` : "restaurant" };
  if (["theme_park", "zoo", "aquarium"].includes(t.tourism)) return { category: "amusement", kind: t.tourism.replace("_", " ") };
  if (t.leisure === "water_park") return { category: "amusement", kind: "water park" };
  if (["museum", "gallery"].includes(t.tourism)) return { category: "culture", kind: t.tourism };
  if (t.amenity === "arts_centre" || t.amenity === "theatre") return { category: "culture", kind: t.amenity.replace("_", " ") };
  if (["park", "garden", "nature_reserve"].includes(t.leisure)) return { category: "outdoors", kind: t.leisure.replace("_", " ") };
  if (t.amenity === "cinema") return { category: "entertainment", kind: "cinema" };
  if (t.leisure === "bowling_alley") return { category: "entertainment", kind: "bowling" };
  if (t.leisure === "sports_centre") return { category: "entertainment", kind: t.sport || "sports centre" };
  if (t.tourism === "viewpoint") return { category: "gems", kind: "viewpoint" };
  if (t.tourism === "attraction") return { category: "gems", kind: "attraction" };
  if (t.historic) return { category: "gems", kind: `historic ${t.historic}` };
  return null;
}
