import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], axes: ["opsz", "SOFT", "WONK"], variable: "--font-fraunces", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  title: { default: "kojo — Explore more. Decide together.", template: "%s · kojo" },
  description: "Discover real places in your city and decide together where to go.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#f7f1e5", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${manrope.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
