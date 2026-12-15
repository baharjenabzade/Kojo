import Link from "next/link";
import { notFound } from "next/navigation";
import { Accessibility, ArrowLeft, Clock, ExternalLink, Globe, Leaf, MapPin, Navigation, Phone } from "lucide-react";
import { AppShell } from "@/components/Nav";
import { AddToAdventure } from "@/components/AddToAdventure";
import { MiniMap } from "@/components/MiniMap";
import { OpenBadge } from "@/components/PlaceCard";
import { PlaceArt } from "@/components/PlaceArt";
import { SaveButton } from "@/components/SaveButton";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { isOpenAt } from "@/lib/hours";
import { getPlace } from "@/lib/osm";
import { cuisineLabel, kindLabel, placeName } from "@/lib/i18n";
import { getT } from "@/lib/lang";

type Props = { params: Promise<{ type: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const { type, id } = await params;
  const t = await getT();
  const p = await getPlace(`${type}/${id}`).catch(() => null);
  return { title: p ? placeName(p, t.lang) : t("Place") };
}

function Row({ icon: I, label, children }: { icon: typeof Clock; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-3.5">
      <I className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-[13px] font-semibold text-ink-soft">{label}</dt>
        <dd className="mt-0.5 break-words text-[15.5px] text-ink">{children}</dd>
      </div>
    </div>
  );
}

export default async function PlacePage({ params }: Props) {
  const { type, id } = await params;
  const t = await getT();
  let place;
  try {
    place = await getPlace(`${type}/${id}`);
  } catch (e) {
    return (
      <AppShell>
        <div className="sheet p-8">
          <h1 className="display text-[32px] font-semibold text-pine">{t("Couldn't load this place")}</h1>
          <p className="mt-2 text-ink-soft">{(e as Error).message}</p>
          <Link href={`/place/${type}/${id}`} className="btn btn-primary mt-5">{t("Try again")}</Link>
        </div>
      </AppShell>
    );
  }
  if (!place) notFound();
  const open = isOpenAt(place, new Date());
  const diet = Object.entries(place.diet).filter(([, v]) => v && v !== "no").map(([k, v]) => (v === "only" ? t("{diet} only", { diet: t(k) }) : t(k)));
  const dest = `${place.lat},${place.lng}`;
  const cat = CATEGORY_BY_ID[place.category];

  return (
    <AppShell>
      <div className="sheet p-3 sm:p-5">
        <Link href="/explore" className="btn btn-quiet mb-2 -ms-1"><ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" /> {t("Back to explore")}</Link>
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <PlaceArt place={place} priority className="aspect-[4/3] rounded-[var(--radius-panel)] sm:aspect-[16/10]" />
            {!place.image && <p className="meta mt-2">{t("No photo of this place is on record yet, so we show an illustration instead.")}</p>}
            <div className="mt-4 h-64 overflow-hidden rounded-[var(--radius-panel)] border border-line">
              <MiniMap place={place} />
            </div>
          </div>

          <div className="lg:col-span-5">
            <h1 dir="auto" className="display text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] text-pine">{placeName(place, t.lang)}</h1>
            <p className="meta mt-1.5 text-[15px]">{t(cat.label)} · {kindLabel(place.kind, t.lang)}</p>
            {place.nameLocal && <p dir="auto" className="mt-1 text-[17px] text-ink-soft">{t.lang === "fa" ? place.name : place.nameLocal}</p>}
            <div className="mt-3"><OpenBadge open={open} /></div>
            {place.description && <p dir="auto" className="mt-4 text-[16px] leading-relaxed text-ink">{place.description}</p>}

            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <AddToAdventure placeId={place.id} />
              <SaveButton placeId={place.id} />
            </div>

            <dl className="mt-4 divide-y divide-line border-t border-line">
              <Row icon={MapPin} label={t("Address")}>{place.address ? <span dir="auto">{place.address}</span> : t("Not listed on the map")}</Row>
              <Row icon={Clock} label={t("Opening hours")}>
                {place.openingHours ? <span dir="ltr" className="block whitespace-pre-line text-start">{place.openingHours.split(/;\s*/).join("\n")}</span> : t("Not listed. Check with the place before you go.")}
              </Row>
              {place.cuisine && <Row icon={Leaf} label={t("Cuisine")}><span className="capitalize">{cuisineLabel(place.cuisine, t.lang)}</span></Row>}
              {diet.length > 0 && <Row icon={Leaf} label={t("Dietary options listed")}><span className="capitalize">{diet.join(t.lang === "fa" ? "، " : ", ")}</span></Row>}
              {place.wheelchair && <Row icon={Accessibility} label={t("Wheelchair access")}><span className="capitalize">{t(place.wheelchair)}</span></Row>}
              {place.website && (
                <Row icon={Globe} label={t("Website")}>
                  <a dir="ltr" href={place.website} target="_blank" rel="noopener noreferrer" className="font-semibold text-forest-deep underline">{place.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a>
                </Row>
              )}
              {place.phone && <Row icon={Phone} label={t("Phone")}><a dir="ltr" href={`tel:${place.phone.replace(/\s/g, "")}`} className="font-semibold text-forest-deep underline tabular">{place.phone}</a></Row>}
            </dl>

            <div className="mt-4 flex flex-wrap gap-2">
              <a className="btn btn-pine" href={`https://www.google.com/maps/dir/?api=1&destination=${dest}`} target="_blank" rel="noopener noreferrer">
                <Navigation className="h-4 w-4 text-peach" aria-hidden="true" /> {t("Directions")}
              </a>
              <a className="btn btn-ghost" href={`https://www.openstreetmap.org/${place.id}`} target="_blank" rel="noopener noreferrer">
                {t("View on OpenStreetMap")} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
            <p className="meta mt-4">{t("Details from OpenStreetMap contributors. Ratings and prices aren't part of open map data, so we don't show any.")}</p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
