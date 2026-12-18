import Image from "next/image";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { CITY_COOKIE } from "@/lib/cities";
import { AppShell } from "@/components/Nav";
import { NewAdventure } from "./NewAdventure";
import { getT } from "@/lib/lang";
import crowd from "../../../../public/art/crowd.webp";

export async function generateMetadata() {
  return { title: (await getT())("Start an adventure") };
}

export default async function Page() {
  const city = (await cookies()).get(CITY_COOKIE)?.value ?? "";
  const t = await getT();
  return (
    <AppShell>
      <div className="sheet grid overflow-hidden lg:grid-cols-12">
        <div className="relative hidden lg:col-span-5 lg:block">
          <Image src={crowd} alt={t("Illustration of people seen from above heading off across a city square with bags, maps and phones")} fill quality={90} placeholder="blur" sizes="40vw" className="object-cover object-center" />
        </div>
        <div className="p-5 sm:p-8 lg:col-span-7 lg:p-12">
          <h1 className="display text-[clamp(2.1rem,4vw,3.2rem)] font-semibold leading-[1.02] text-pine">{t("Start an adventure")}</h1>
          <p className="mt-2 max-w-md text-[16px] text-ink-soft">{t("Set the basics, share the link, and let everyone weigh in. No sign-up for anyone.")}</p>
          <div className="mt-8 max-w-lg">
            <Suspense><NewAdventure initialCity={city} /></Suspense>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
