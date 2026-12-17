import { PinLoader } from "@/components/Intro";
import { getT } from "@/lib/lang";

export default async function Loading() {
  return <PinLoader label={(await getT())("Loading")} />;
}
