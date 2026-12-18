"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { Heart, X } from "lucide-react";
import streetCorner from "../../public/art/street-corner.webp";
import { useT } from "./Lang";

const SPRING = { type: "spring", stiffness: 380, damping: 32 } as const;

// Landing-page demo of the vote mechanism: the card leans to Like, the count ticks, the group bar fills.
// Decorative (aria-hidden); loops only while on screen; reduced motion keeps the still frame.
export function HeroVoteDemo() {
  const t = useT();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { amount: 0.4 });
  const reduce = useReducedMotion();
  const lean = useMotionValue(0); // 0 = resting, 1 = fully leaning toward Like
  const rotate = useTransform(lean, [0, 1], [-4, 3]);
  const x = useTransform(lean, [0, 1], [0, 18]);
  const stamp = useTransform(lean, [0.45, 1], [0, 1]);
  const likeScale = useTransform(lean, [0, 1], [1, 1.14]);
  const [card, setCard] = useState(3);
  const [done, setDone] = useState(3);

  useEffect(() => {
    if (reduce || !inView) return;
    let live = true;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      while (live) {
        await wait(1400);
        if (!live || document.hidden) continue;
        await animate(lean, 1, { duration: 0.7, ease: [0.16, 1, 0.3, 1] });
        await wait(350);
        if (!live) break;
        setCard((c) => (c >= 9 ? 3 : c + 1));
        setDone((d) => (d >= 4 ? 4 : d + 1));
        await animate(lean, 0, SPRING);
        await wait(2200);
        setDone(3);
      }
    })();
    return () => {
      live = false;
      lean.set(0);
    };
  }, [reduce, inView, lean]);

  return (
    <div ref={root} aria-hidden="true" dir="ltr" className="pointer-events-none absolute inset-0">
      <div className="hero-pop absolute -bottom-10 left-4 w-[min(260px,62%)] sm:left-[-28px]">
      <motion.div style={{ rotate, x }} className="rounded-[22px] bg-sheet p-2.5 shadow-[var(--shadow-float)]">
        <div className="relative overflow-hidden rounded-[16px]">
          <Image src={streetCorner} alt="" quality={90} sizes="260px" className="aspect-[4/3] h-auto w-full object-cover object-[58%_70%]" />
          <span className="absolute left-2 top-2 rounded-lg bg-sheet/90 px-2 py-0.5 text-[12px] font-bold text-pine tabular">{t("{a} / {b}", { a: card, b: 10 })}</span>
          <motion.span
            style={{ opacity: stamp }}
            className="display absolute right-3 top-3 rotate-[10deg] rounded-lg border-2 border-sage bg-pine/35 px-2 py-0.5 text-[15px] font-semibold italic text-sheet backdrop-blur-[2px]"
          >
            {t("Like")}
          </motion.span>
        </div>
        <div className="flex items-center justify-between px-1.5 pb-1 pt-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-full border border-line text-terracotta-deep"><X className="h-5 w-5" /></span>
          <span dir="auto" className="text-[13px] font-semibold text-ink-soft">{t("Swipe to vote")}</span>
          <motion.span style={{ scale: likeScale }} className="grid h-10 w-10 place-items-center rounded-full bg-forest text-white">
            <Heart className="h-5 w-5" />
          </motion.span>
        </div>
      </motion.div>
      </div>

      <div className="hero-pop hero-pop-late absolute -right-2 top-6 hidden rounded-2xl border border-sheet/60 bg-sheet/70 px-4 py-3 shadow-[var(--shadow-float)] backdrop-blur-md sm:block">
        <p dir="auto" className="text-[13px] font-semibold text-ink-soft">{t("Group voting")}</p>
        <div className="mt-1.5 flex items-center gap-2">
          <div className="h-2 w-28 overflow-hidden rounded-full bg-sand">
            <motion.div className="h-full origin-left rounded-full bg-forest" animate={{ scaleX: done / 4 }} initial={false} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} />
          </div>
          <span dir="auto" className="min-w-[5.6rem] text-[13px] font-bold text-pine tabular">{done === 4 ? t("All {n} done", { n: 4 }) : t("{a} of {b} done", { a: done, b: 4 })}</span>
        </div>
      </div>
    </div>
  );
}
