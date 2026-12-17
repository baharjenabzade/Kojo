import Link from "next/link";
import { Mark } from "@/components/Logo";
import { getT } from "@/lib/lang";

export default async function NotFound() {
  const t = await getT();
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <div className="flex justify-center"><Mark size={56} /></div>
        <h1 className="display mt-5 text-[40px] font-semibold text-pine">{t("Off the map")}</h1>
        <p className="mt-2 text-ink-soft">{t("This page doesn't exist, or the place is no longer on OpenStreetMap.")}</p>
        <Link href="/dashboard" className="btn btn-primary mt-6">{t("Back to kojo")}</Link>
      </div>
    </main>
  );
}
