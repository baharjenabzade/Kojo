import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope, Vazirmatn } from "next/font/google";
import { LangProvider } from "@/components/Lang";
import { dirOf } from "@/lib/i18n";
import { getLang, getT } from "@/lib/lang";
import { OG_IMAGE, siteOrigin } from "@/lib/site";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], axes: ["opsz", "SOFT", "WONK"], variable: "--font-fraunces", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
// Persian glyphs fall through to Vazirmatn from both font stacks.
const vazir = Vazirmatn({ subsets: ["arabic", "latin"], variable: "--font-vazir", display: "swap" });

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
    <html lang={lang} dir={dirOf(lang)} className={`${fraunces.variable} ${manrope.variable} ${vazir.variable}`}>
      <body className="min-h-dvh">
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
