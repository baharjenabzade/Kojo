import { getT } from "@/lib/lang";

// The page is a client component, so its tab title is set here.
export async function generateMetadata() {
  return { title: (await getT())("Saved places") };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
