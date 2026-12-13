import { Suspense } from "react";
import { AppShell } from "@/components/Nav";
import { Hub } from "./Hub";

export const metadata = { title: "Adventure" };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <AppShell>
      <Suspense>
        <Hub code={code.toUpperCase()} />
      </Suspense>
    </AppShell>
  );
}
