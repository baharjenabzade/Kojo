import { cookies } from "next/headers";
import { Suspense } from "react";
import { CITY_COOKIE } from "@/lib/cities";
import { AppShell } from "@/components/Nav";
import { Explorer } from "./Explorer";

export const metadata = { title: "Explore" };

export default async function ExplorePage() {
  const city = (await cookies()).get(CITY_COOKIE)?.value ?? "";
  return (
    <AppShell wide>
      <Suspense>
        <Explorer initialCity={city} />
      </Suspense>
    </AppShell>
  );
}
