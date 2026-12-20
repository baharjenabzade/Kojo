"use client";
import Link from "next/link";
import { useId } from "react";
import { useT } from "./Lang";

/** Pin with its round hole and two curled fingers: the user's OK-pin logo, traced (880x960 drawing). */
const BODY = "M457.3 116C460.5 115 462.6 114.8 466 115.1C469.4 115.4 472 114.7 478 117.7C484 120.7 493.7 125.9 502 132.9C510.3 140 518.2 148 527.6 160C536.9 172 547.1 185.3 558 205C569 224.7 584.7 257 593.2 278C601.7 299 605.2 316.7 609 331C612.8 345.3 614.2 352.2 616 364C617.9 375.8 619.3 388.7 620.2 402C621 415.3 621.3 431.7 621.1 444C620.9 456.3 620.5 464.2 619 476C617.6 487.8 617.9 495.5 612.7 515C607.4 534.5 596.4 570 587.4 593C578.4 616 566 638.5 558.6 653C551.3 667.5 554.5 662.2 543.1 680C531.7 697.8 510 733.1 490.5 760C471 786.9 443.9 820.2 426 841.5C408.1 862.8 392.5 878.9 383 887.8C373.5 896.7 374.5 893.3 369 895C363.5 896.7 356.1 898.5 350 898.2C343.9 897.9 337.6 895.3 332.6 893C327.6 890.7 331.6 896.3 320 884.6C308.4 872.8 286.2 850.5 263 822.4C239.8 794.3 202.3 745.9 180.6 716C158.9 686.1 144.1 660.7 132.9 643C121.7 625.3 119.4 621.3 113.5 610C107.7 598.7 102.2 587 97.5 575C92.9 563 88.7 549.3 85.9 538C83 526.7 81.5 517.7 80.5 507C79.6 496.3 79.5 484.5 80.3 474C81.1 463.5 82.7 455.2 85.6 444C88.4 432.8 92.9 418.2 97.4 407C102 395.8 106.6 387.1 113 377C119.4 366.9 126.3 356.7 136 346.3C145.7 335.9 159.5 322.9 171 314.4C182.5 306 192 301 205 295.4C218 289.7 234.5 283.9 249 280.6C263.5 277.4 276.5 276 292 276C307.5 275.9 327.5 278 342 280.3C356.5 282.5 365.9 285 379 289.5C392.1 293.9 415.8 306.2 420.8 307C425.7 307.8 418.1 301.6 408.6 294C399.2 286.4 375.8 268.9 364 261.3C352.2 253.7 349.2 253.2 338 248.5C326.8 243.8 306.2 237.3 297 233C287.8 228.8 286.5 227 283 223C279.5 219 276.9 213.8 275.9 209C274.9 204.2 275 199 277 194C279.1 189 283.8 182.8 288 179.2C292.2 175.5 296.5 173.2 302 172C307.5 170.8 312.2 170.8 321 172C329.8 173.3 341.3 174.5 355 179.3C368.7 184 386.5 191.1 403 200.6C419.5 210.1 440.7 225.8 453.8 236C466.9 246.2 473.2 253.2 481.5 262C489.9 270.8 500.5 286 504 288.9C507.5 291.7 506.2 288.8 502.3 279C498.3 269.2 490.9 248.2 480.3 230C469.6 211.8 446.2 182 438.3 170C430.3 158 433.7 162.3 432.7 158C431.7 153.7 431.7 148.3 432.4 144C433.1 139.7 434.5 135.8 436.9 132C439.3 128.2 443.6 123.7 447 121.1C450.4 118.4 454.2 117 457.3 116ZM329 379C338 378.2 349.2 378.1 358 379.1C366.8 380 374.7 382.4 382 384.7C389.3 387.1 395.2 389.3 402 393.1C408.8 396.8 416.5 402.1 423 407.4C429.5 412.7 435.7 418.7 441 424.9C446.3 431.2 450.9 437.8 454.9 445C458.9 452.2 462.6 460.2 465.1 468C467.7 475.8 469.2 484.7 470.2 492C471.2 499.3 471.6 505 471.1 512C470.6 519 469.3 526.8 467.2 534C465.1 541.2 462.1 548.2 458.4 555C454.6 561.8 450 568.7 444.8 575C439.7 581.3 433.6 587.8 427.6 593C421.7 598.2 416.1 602.4 409 606.3C401.9 610.3 393 614 385 616.5C377 619.1 369 621 361 621.9C353 622.8 345.4 622.7 337 621.9C328.6 621.1 318.7 619.1 310.8 617C303 614.9 296.8 612.7 290 609.3C283.2 606 276.4 601.9 270 597C263.6 592.1 258 587.2 251.7 580C245.4 572.8 237 561.5 232.3 554C227.7 546.5 225.9 541.8 223.7 535C221.4 528.2 219.7 521.3 218.9 513C218 504.7 217.9 492.8 218.5 485C219.1 477.2 220.2 473 222.5 466C224.9 459 228.4 450.4 232.5 443C236.6 435.6 241.4 428 247 421.4C252.6 414.8 259.5 408.6 266 403.5C272.5 398.4 279.7 393.9 286 390.6C292.3 387.3 296.8 385.6 304 383.7C311.2 381.7 320 379.8 329 379Z";
/** The small curled finger, cut out of BODY so it can wave. ROOT runs past the knuckle into the pin so no seam opens while it moves. */
const FINGER = "M418 302 L250 235 L262 150 L420 165 L470 240 L506 284 Z";
const FINGER_ROOT = "M418 302 L250 235 L262 150 L420 165 L470 240 L506 284 L512 345 L405 350 Z";

/** Two motion ticks: the pin is "picked". */
const TICKS = "M655 107 L617 188 M764 190 L682 241";

/**
 * kojo's mark: "where?" answered with a pin that says "OK, here".
 * animate: "intro" drops the pin in and waves the finger; "loop" keeps it bouncing and waving for loaders.
 */
export function Mark({ size = 30, light = false, color, animate }: { size?: number; light?: boolean; color?: string; animate?: "intro" | "loop" }) {
  const id = useId().replace(/:/g, "");
  const ink = color ?? (light ? "#ffffff" : "#f2653f");
  return (
    <svg width={size} height={size} viewBox="30 85 810 810" aria-hidden="true" className={animate ? `kj-mark kj-a-${animate}` : undefined} style={{ overflow: "visible" }}>
      {/* evenodd cuts the hole through, so the mark works on any background. */}
      {animate ? (
        <>
          <defs>
            <mask id={`kj-m${id}`} maskUnits="userSpaceOnUse">
              <rect x="0" y="0" width="900" height="1000" fill="#fff" />
              <path d={FINGER} fill="#000" />
            </mask>
            <clipPath id={`kj-c${id}`}><path d={FINGER_ROOT} /></clipPath>
          </defs>
          <path d={BODY} fill={ink} fillRule="evenodd" mask={`url(#kj-m${id})`} />
          <g className="kj-finger" style={{ ["--i" as string]: 0 }}>
            <path d={BODY} fill={ink} fillRule="evenodd" clipPath={`url(#kj-c${id})`} />
          </g>
        </>
      ) : (
        <path d={BODY} fill={ink} fillRule="evenodd" />
      )}
      <path d={TICKS} fill="none" stroke={light ? "rgba(255,255,255,.75)" : "#1f2430"} strokeWidth="36" strokeLinecap="round" />
    </svg>
  );
}

/** "kojo" in English, «کوجو» in Farsi: Shirazi for "where?". */
export function Logo({ href = "/", light = false, size = 30 }: { href?: string; light?: boolean; size?: number }) {
  const t = useT();
  return (
    <Link href={href} className={`inline-flex items-center gap-2 rounded-xl ${light ? "text-sheet" : "text-pine"}`} aria-label={t("kojo home")}>
      <Mark size={size} light={light} />
      <span className="display text-[26px] font-semibold leading-none tracking-[-0.03em]" style={{ lineHeight: 1 }}>
        {t("kojo")}
      </span>
    </Link>
  );
}
