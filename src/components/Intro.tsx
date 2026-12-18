import { Heart } from "lucide-react";
import { Mark } from "./Logo";

/**
 * First-visit splash: the pin drops in, waves, and the page wipes up from under it.
 * Shown once per browser session; pure CSS so it starts before any JavaScript loads.
 * The inline script decides before first paint, so returning visitors never see it flash.
 */
export function Intro({ word }: { word: string }) {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(!sessionStorage.getItem("kojo_intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.intro="1";sessionStorage.setItem("kojo_intro","1")}}catch(e){}`,
        }}
      />
      <div className="kj-intro" aria-hidden="true">
        <div className="flex flex-col items-center">
          {/* One card is passed, the next is liked, and the liked one becomes the pin: the place is chosen. */}
          <div className="kj-stage">
            <span className="kj-card kj-card-b"><Heart className="kj-heart" fill="currentColor" strokeWidth={0} /></span>
            <span className="kj-card kj-card-a" />
            <span className="kj-logo"><Mark size={120} light animate="intro" /></span>
          </div>
          <span className="kj-intro-word display mt-4 text-[44px] font-semibold leading-none text-white">{word}</span>
        </div>
      </div>
    </>
  );
}

/** Route-change loader: the pin hops, its shadow breathes. */
export function PinLoader({ label }: { label: string }) {
  return (
    <div role="status" className="grid min-h-[60vh] place-items-center">
      <div className="flex flex-col items-center gap-1">
        <Mark size={64} animate="loop" />
        <span className="kj-shadow h-2 w-10 rounded-full bg-pine/15" aria-hidden="true" />
        <span className="sr-only">{label}</span>
      </div>
    </div>
  );
}
