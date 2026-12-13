export type Person = { name: string; hue: number; id?: string };

export function Avatar({ p, size = 32, ring = true }: { p: Person; size?: number; ring?: boolean }) {
  const initial = (p.name || "?").trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      title={p.name || "Guest"}
      className={`inline-grid shrink-0 place-items-center rounded-full font-bold text-pine ${ring ? "ring-2 ring-sheet" : ""}`}
      style={{ width: size, height: size, fontSize: size * 0.42, background: `hsl(${p.hue} 38% 82%)` }}
    >
      {initial}
    </span>
  );
}

export function AvatarStack({ people, max = 4, size = 30 }: { people: Person[]; max?: number; size?: number }) {
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  return (
    <span className="inline-flex items-center" aria-label={`${people.length} ${people.length === 1 ? "person" : "people"}: ${people.map((p) => p.name || "Guest").join(", ")}`}>
      {shown.map((p, i) => (
        <span key={p.id ?? i} style={{ marginLeft: i ? -size * 0.3 : 0 }}>
          <Avatar p={p} size={size} />
        </span>
      ))}
      {extra > 0 && (
        <span className="ml-1.5 text-[13px] font-semibold text-ink-soft tabular">+{extra}</span>
      )}
    </span>
  );
}
