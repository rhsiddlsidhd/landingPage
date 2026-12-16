export function CompareCta({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone: "dark" | "light";
}) {
  return (
    <a
      href="#compare"
      className={
        tone === "dark"
          ? "inline-flex min-h-[44px] items-center rounded-full border border-lime px-5 py-2 font-semibold text-lime underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime active:underline active:decoration-2"
          : "inline-flex min-h-[44px] items-center rounded-full border border-ink bg-ink px-5 py-2 font-semibold text-lime underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink active:underline active:decoration-2"
      }
    >
      {children}
    </a>
  );
}
