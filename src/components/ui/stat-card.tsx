type StatCardProps = {
  id: string;
  value: string;
  description: string;
  caveat: string;
  source: string;
  tone: "dark" | "light";
};

export function StatCard({
  id,
  value,
  description,
  caveat,
  source,
  tone,
}: StatCardProps) {
  const secondary =
    tone === "dark" ? "text-dark-secondary" : "text-light-secondary";

  return (
    <li
      data-stat-id={id}
      className="flex flex-col gap-4 rounded-2xl border border-current/20 p-5 text-base leading-relaxed break-keep"
    >
      <p className="font-mono text-3xl font-bold tracking-tight tabular-nums xl:text-4xl">
        {value}
      </p>
      <p>{description}</p>
      <p className={`border-l-2 pl-3 ${secondary}`}>{caveat}</p>
      <p className={`mt-auto pt-2 leading-normal ${secondary}`}>
        <cite className="not-italic">{source}</cite>
      </p>
    </li>
  );
}
