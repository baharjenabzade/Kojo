"use client";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { isoOf, monthGrid } from "@/lib/shamsi";

const WEEK = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const parse = (v: string) => new Date(`${v}T12:00`);
const part = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("fa-IR", o);
/** "دوشنبه ۳۰ آذر ۱۴۰۵" */
const long = (d: Date) => `${part(d, { weekday: "long" })} ${part(d, { day: "numeric" })} ${part(d, { month: "long" })} ${part(d, { year: "numeric" })}`;

/**
 * A Shamsi month calendar for Farsi readers, in place of the browser's Gregorian date picker.
 * The value stays a Gregorian ISO day (yyyy-mm-dd), so the rest of the form is unchanged.
 */
export function ShamsiDatePicker({ id, value, min, onChange, ...aria }: {
  id: string;
  value: string;
  min?: string;
  onChange: (v: string) => void;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => parse(value));
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const grid = monthGrid(view);
  const today = isoOf(new Date());

  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"], button[data-day]:not(:disabled)')?.focus();
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);

  const close = () => { setOpen(false); trigger.current?.focus(); };

  return (
    <div ref={box} className="relative" onKeyDown={(e) => e.key === "Escape" && open && (e.stopPropagation(), close())}>
      <button
        ref={trigger}
        id={id}
        type="button"
        className="field flex items-center justify-between gap-2 text-start"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`تاریخ: ${long(parse(value))}`}
        onClick={() => { setView(parse(value)); setOpen(!open); }}
        {...aria}
      >
        <span>{long(parse(value))}</span>
        <CalendarDays className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true" />
      </button>
      {open && (
        <div role="dialog" aria-label="انتخاب تاریخ" className="absolute start-0 z-30 mt-2 w-[min(320px,calc(100vw-3rem))] rounded-[var(--radius-panel)] border border-line bg-sheet p-3 shadow-[var(--shadow-float)]">
          <div className="flex items-center justify-between">
            <button type="button" className="grid h-9 w-9 place-items-center rounded-full hover:bg-sand" aria-label="ماه قبل" onClick={() => setView(grid.prev)}>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <p className="font-semibold text-pine" aria-live="polite">{`${part(grid.days[0], { month: "long" })} ${part(grid.days[0], { year: "numeric" })}`}</p>
            <button type="button" className="grid h-9 w-9 place-items-center rounded-full hover:bg-sand" aria-label="ماه بعد" onClick={() => setView(grid.next)}>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[12.5px] text-ink-soft" aria-hidden="true">
            {WEEK.map((w) => <span key={w}>{w}</span>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {Array.from({ length: grid.lead }, (_, i) => <span key={`b${i}`} />)}
            {grid.days.map((d) => {
              const v = isoOf(d);
              const picked = v === value;
              return (
                <button
                  key={v}
                  type="button"
                  data-day
                  disabled={!!min && v < min}
                  aria-pressed={picked}
                  aria-label={long(d)}
                  onClick={() => { onChange(v); close(); }}
                  className={`tabular h-9 rounded-full text-[14px] transition-colors disabled:cursor-not-allowed disabled:text-ink-soft/40 ${
                    picked ? "bg-forest font-semibold text-white" : v === today ? "font-semibold text-forest-deep ring-1 ring-forest/40 hover:bg-sage" : "hover:bg-sand"
                  }`}
                >
                  {d.toLocaleDateString("fa-IR", { day: "numeric" })}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
