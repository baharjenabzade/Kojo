import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree, Gochi_Hand, Lalezar, Vazirmatn } from "next/font/google";
import { LangProvider } from "@/components/Lang";
import { dirOf, translate } from "@/lib/i18n";
import { Intro } from "@/components/Intro";
import { getLang, getT } from "@/lib/lang";
import { OG_IMAGE, siteOrigin } from "@/lib/site";
import "leaflet/dist/leaflet.css";
import "./globals.css";

// Headings: Bricolage Grotesque (Latin) and Lalezar (Persian). Body: Figtree (Latin) and Vazirmatn (Persian).
// The Latin fonts get no Arial fallback: Arial has Persian letters and would win over the Persian fonts.
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap", adjustFontFallback: false });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap", adjustFontFallback: false });
const lalezar = Lalezar({ subsets: ["arabic"], weight: "400", variable: "--font-lalezar", display: "swap" });
const vazir = Vazirmatn({ subsets: ["arabic", "latin"], variable: "--font-vazir", display: "swap" });
// The footer's handwriting; served from this site so visitors never contact Google. Not preloaded: only the footer uses it.
const gochi = Gochi_Hand({ subsets: ["latin"], weight: "400", variable: "--font-gochi", display: "swap", preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  const description = t("Discover real places in your city and decide together where to go.");
  return {
    metadataBase: new URL(await siteOrigin()),
    title: { default: t("kojo — Explore more. Decide together."), template: t("%s · kojo") },
    description,
    icons: { icon: "/icon.svg" },
    openGraph: { siteName: t("kojo"), title: t("kojo — Explore more. Decide together."), description, images: [OG_IMAGE], locale: t.lang === "fa" ? "fa_IR" : "en_GB", type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#f7f1e5", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html suppressHydrationWarning lang={lang} dir={dirOf(lang)} className={`${bricolage.variable} ${figtree.variable} ${lalezar.variable} ${vazir.variable} ${gochi.variable}`}>
      <body className="min-h-dvh">
        {/* Map tiles come from here; opening the connection early saves a round trip. */}
        <link rel="preconnect" href="https://tile.openstreetmap.org" />
        <Intro word={translate(lang, "kojo?")} />
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
