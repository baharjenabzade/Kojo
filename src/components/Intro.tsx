import { Mark } from "./Logo";

/**
 * First-visit splash: a hand swipes a card away and folds into the OK pin, the finger waves, and the page wipes up from under it.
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
          {/* An open hand swipes a card away, then its fingers curl into the OK pin: the place is chosen. */}
          <div className="kj-stage">
            <span className="kj-card kj-card-a" />
            {/* One white shape: an open hand outline that reshapes into the OK pin (see .kj-morph); the hole opens as thumb meets finger. */}
            <span className="kj-hand"><span className="kj-morph" /><span className="kj-hole" /></span>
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
