import type { Metadata } from "next";
import { byCode, winnerPlace } from "@/lib/adventure";
import { placeName } from "@/lib/i18n";
import { getT } from "@/lib/lang";
import { OG_IMAGE } from "@/lib/site";

/** Link previews for invites and results (Telegram, WhatsApp and others read these tags). */
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const t = await getT();
  const adv = await byCode((await params).code).catch(() => undefined);
  if (!adv) return { title: t("Adventure") };
  const winner = adv.status === "done" ? await winnerPlace(adv) : null;
  const description = winner
    ? t("We're going to {place}! Decided together with kojo.", { place: placeName(winner, t.lang) })
    : t("Join “{name}” on kojo with code {code}. Answer a few questions, then vote together on where to go.", { name: adv.name, code: adv.code });
  const image = winner?.image ? { url: winner.image.url } : OG_IMAGE;
  return {
    title: adv.name,
    description,
    openGraph: { title: adv.name, description, images: [image], type: "website" },
    twitter: { card: "summary_large_image", title: adv.name, description },
  };
}

export default function AdventureLayout({ children }: { children: React.ReactNode }) {
  return children;
}
