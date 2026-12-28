const BUILDER_STATS = [
  { value: "Fully", label: "open source" },
  { value: "13+", label: "chains supported" },
  { value: "100%", label: "local & private" },
] as const;

export function BuilderStats() {
  return (
    <ul
      className="flex flex-wrap items-end justify-center gap-6 text-center text-[13px] text-muted-foreground sm:gap-10"
      aria-label="Builder highlights"
    >
      {BUILDER_STATS.map((stat) => (
        <li key={stat.label}>
          <span className="block font-display text-[22px] font-bold tabular-nums text-foreground">
            {stat.value}
          </span>
          {stat.label}
        </li>
      ))}
    </ul>
  );
}
