import { Coffee, Dices, FerrisWheel, Landmark, Sparkles, Ticket, Trees, UtensilsCrossed, type LucideProps } from "lucide-react";
import type { CategoryId } from "@/lib/types";

const ICONS = {
  cafe: Coffee,
  restaurant: UtensilsCrossed,
  games: Dices,
  amusement: FerrisWheel,
  culture: Landmark,
  outdoors: Trees,
  entertainment: Ticket,
  gems: Sparkles,
} as const;

export function CategoryIcon({ id, ...props }: { id: CategoryId } & LucideProps) {
  const I = ICONS[id] ?? Sparkles;
  return <I aria-hidden="true" strokeWidth={1.8} {...props} />;
}
