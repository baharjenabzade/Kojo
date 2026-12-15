import { headers } from "next/headers";

export const OG_IMAGE = { url: "/og.jpg", width: 1200, height: 630 };

/** Absolute origin for link previews (Telegram needs full image URLs). */
export async function siteOrigin() {
  if (process.env.URL) return process.env.URL; // set by Netlify
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "localhost:3000"}`;
}
