type BarSegment = {
  label: string;
  value: number;
  pattern: "solid" | "stripes" | "none";
};

type StatCardProps = {
  id: string;
  value: string;
  countTo?: number;
  suffix?: string;
  description: string;
  bar?: { segments: readonly BarSegment[] };
  caveat: string;
  source: string;
  tone: "dark" | "light";
};

export function StatCard({
  id,
  value,
  countTo,
  suffix,
  description,
  bar,
  caveat,
  source,
  tone,
}: StatCardProps) {
  const secondary =
    tone === "dark" ? "text-dark-secondary" : "text-light-secondary";
  const patterns = {
    solid: tone === "dark" ? "bg-lime" : "bg-lime-deep",
    stripes: `${tone === "dark" ? "text-lime" : "text-lime-deep"} bg-[repeating-linear-gradient(135deg,currentColor_0_2px,transparent_2px_5px)]`,
    none: "border border-current",
  };

  return (
    <li
      data-stat-id={id}
      className="flex flex-col gap-4 rounded-2xl border border-current/20 p-5 text-base leading-relaxed break-keep"
    >
      <p className="font-mono text-3xl font-bold tracking-tight tabular-nums xl:text-4xl">
        {countTo === undefined ? (
          value
        ) : (
          <>
            {/* Screen readers get the final value, not the animated digits. */}
            <span aria-hidden="true">
              <span className="inline-block" data-count-to={countTo}>
                {countTo}
              </span>
              {suffix}
            </span>
            <span className="sr-only">{value}</span>
          </>
        )}
      </p>
      <p>{description}</p>
      {bar && (
        <div>
          <div
            role="img"
            aria-label={bar.segments
              .map(({ label, value }) => `${label} ${value}%`)
              .join(", ")}
            className={`flex h-4 overflow-hidden rounded-full ${secondary}`}
          >
            {bar.segments.map(({ label, value, pattern }) => (
              <div
                key={label}
                className={`shrink-0 first:rounded-l-full last:rounded-r-full ${patterns[pattern]}`}
                style={{ width: `${value}%` }}
              />
            ))}
          </div>
          <ul role="list" className={`mt-3 space-y-1 text-base ${secondary}`}>
            {bar.segments.map(({ label, value, pattern }) => (
              <li key={label} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className={`mt-[0.4375rem] size-3 shrink-0 rounded-sm ${patterns[pattern]}`}
                />
                <span>{`${label} ${value}%`}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className={`border-l-2 pl-3 ${secondary}`}>{caveat}</p>
      <p className={`mt-auto pt-2 leading-normal ${secondary}`}>
        <cite className="not-italic">{source}</cite>
      </p>
    </li>
  );
}
