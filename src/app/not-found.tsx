import Link from "next/link";
import { Mark } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <Mark size={56} />
        <h1 className="display mt-5 text-[40px] font-semibold text-pine">Off the map</h1>
        <p className="mt-2 text-ink-soft">This page doesn't exist, or the place is no longer on OpenStreetMap.</p>
        <Link href="/dashboard" className="btn btn-primary mt-6">Back to kojo</Link>
      </div>
    </main>
  );
}
