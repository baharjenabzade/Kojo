"use client";

/* A row of photo cards; the one you hover, focus or tap widens and shows its story.
   Stacks into rows on phones. Adapted from an expanding-cards component. */
import * as React from "react";

export interface CardItem {
  id: string;
  title: string;
  description: string;
  imgSrc: string;
  icon: React.ReactNode;
  credit?: string;
}

export function ExpandingCards({ items, defaultActiveIndex = 0, className = "" }: { items: CardItem[]; defaultActiveIndex?: number; className?: string }) {
  const [active, setActive] = React.useState(defaultActiveIndex);
  const [wide, setWide] = React.useState(false);

  React.useEffect(() => {
    const mq = matchMedia("(min-width: 768px)");
    const set = () => setWide(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  const track = items.map((_, i) => (i === active ? "5fr" : "1fr")).join(" ");

  return (
    <ul
      className={`grid h-[620px] w-full gap-2 transition-[grid-template-columns,grid-template-rows] duration-500 ease-out md:h-[480px] ${className}`}
      style={wide ? { gridTemplateColumns: track, gridTemplateRows: "1fr" } : { gridTemplateRows: track, gridTemplateColumns: "1fr" }}
    >
      {items.map((item, i) => (
        <li
          key={item.id}
          tabIndex={0}
          aria-label={item.title}
          data-active={i === active}
          onMouseEnter={() => setActive(i)}
          onFocus={() => setActive(i)}
          onClick={() => setActive(i)}
          className="group relative min-h-0 min-w-0 cursor-pointer overflow-hidden rounded-[22px] bg-pine shadow-[var(--shadow-soft)] outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 md:min-w-[72px]"
        >
          <img
            src={item.imgSrc}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full scale-110 object-cover grayscale transition-all duration-500 ease-out group-data-[active=true]:scale-100 group-data-[active=true]:grayscale-0"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[rgb(20_24_34/0.85)] via-[rgb(20_24_34/0.35)] to-transparent" aria-hidden="true" />

          {item.credit && (
            <small dir="ltr" className="absolute end-3 top-3 max-w-[70%] truncate rounded-full bg-[rgb(20_24_34/0.45)] px-2 py-0.5 text-[10.5px] text-white/80 opacity-0 transition-opacity duration-300 group-data-[active=true]:opacity-100">
              {item.credit}
            </small>
          )}
          <article className="absolute inset-0 flex flex-col justify-end gap-2 p-5">
            {/* Collapsed: the name runs up the side of the card. */}
            <h3 className="absolute bottom-5 start-1/2 hidden -translate-x-1/2 whitespace-nowrap text-[13px] font-semibold tracking-wide text-white/85 transition-opacity duration-300 [writing-mode:vertical-rl] rtl:translate-x-1/2 md:block group-data-[active=true]:opacity-0" aria-hidden="true">
              {item.title}
            </h3>
            <div className="grid h-10 w-10 place-items-center rounded-full bg-sheet text-forest opacity-0 transition-opacity delay-75 duration-300 group-data-[active=true]:opacity-100" aria-hidden="true">
              {item.icon}
            </div>
            <h3 className="display text-[24px] font-semibold leading-tight text-white opacity-0 transition-opacity delay-150 duration-300 group-data-[active=true]:opacity-100">
              {item.title}
            </h3>
            <p className="max-w-sm text-[14.5px] leading-relaxed text-white/85 opacity-0 transition-opacity delay-200 duration-300 group-data-[active=true]:opacity-100">
              {item.description}
            </p>
          </article>
        </li>
      ))}
    </ul>
  );
}
