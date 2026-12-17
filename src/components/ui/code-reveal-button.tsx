"use client";

/* Peel-to-reveal sticker for a group's join code: the first click peels the
   coral sticker off, the next copies the code. Adapted from a coupon-reveal button. */
import * as React from "react";
import { Copy, Check } from "lucide-react";

interface CodeRevealButtonProps extends React.ComponentPropsWithoutRef<"button"> {
  frontText: string;
  backText: string;
  copiedText: string;
  code: string;
  onCopy?: () => void;
}

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export function CodeRevealButton({ frontText, backText, copiedText, code, onCopy, className = "", onClick, ...props }: CodeRevealButtonProps) {
  const ref = React.useRef<HTMLButtonElement>(null);
  const [width, setWidth] = React.useState(280);
  const [hover, setHover] = React.useState(false);
  const [peeled, setPeeled] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  // The clip path works in pixels, so follow the button's real width.
  React.useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  // Top-right corner of the sticker that is still stuck down.
  const peelX = peeled ? -48 : hover ? width - 48 : width - 24;
  const shown = peeled || hover;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!peeled) setPeeled(true);
    else {
      navigator.clipboard.writeText(code).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      onCopy?.();
    }
    onClick?.(e);
  };

  return (
    <button
      ref={ref}
      type="button"
      dir="ltr"
      onClick={handleClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className={`group relative h-13 w-full max-w-70 cursor-pointer select-none overflow-visible rounded-[14px] text-[15px] font-semibold outline-none transition-transform duration-200 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 ${className}`}
      {...props}
    >
      {/* Underneath: the code, or the copied note */}
      <span className={`absolute inset-0 flex items-center justify-center rounded-[14px] border-2 border-dashed transition-colors duration-300 ${copied ? "border-go bg-go/10 text-go" : "border-forest bg-forest/10 text-forest"}`}>
        <span className={`absolute inset-0 flex items-center justify-center gap-2 transition-opacity duration-200 ${shown ? "opacity-100" : "opacity-0"}`}>
          {copied ? (
            <><Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" /><span>{copiedText}</span></>
          ) : (
            <><span className="tabular text-[22px] font-bold tracking-[0.25em]">{code}</span><Copy className="h-4 w-4 opacity-70" aria-hidden="true" /></>
          )}
        </span>
        <span className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 ${shown ? "opacity-0" : "opacity-100"}`}>{backText}</span>
      </span>

      {/* The sticker */}
      <span
        aria-hidden="true"
        style={{ clipPath: `polygon(0px 0px, ${peelX}px 0px, ${peelX - 24}px 100%, 0px 100%)`, transition: `clip-path 400ms ${EASE}` }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-[14px] bg-forest text-white shadow-md motion-reduce:transition-none"
      >
        <span className="truncate px-6 text-center">{frontText}</span>
      </span>

      {/* The corner that curls up */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-1 origin-bottom-left motion-reduce:transition-none"
        style={{
          height: 56, width: 48,
          left: peeled ? -36 : peelX - 36,
          opacity: peeled ? 0 : 1,
          transform: `scale(${peeled ? 0.8 : hover ? 1.05 : 1})`,
          transition: `left 400ms ${EASE}, transform 400ms ${EASE}, opacity 250ms ease-out`,
        }}
      >
        <svg width="48" height="56" viewBox="0 0 48 56" fill="none" className="drop-shadow-[-3px_4px_5px_rgba(0,0,0,0.18)]">
          <path d="M 36 4 L 12 52 L 28 56 Z" fill="url(#kojo-peel)" />
          <defs>
            <linearGradient id="kojo-peel" x1="36" y1="4" x2="18" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#f2653f" stopOpacity="0.4" />
              <stop offset="25%" stopColor="#f2653f" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#c4441f" stopOpacity="1" />
            </linearGradient>
          </defs>
        </svg>
      </span>
    </button>
  );
}
