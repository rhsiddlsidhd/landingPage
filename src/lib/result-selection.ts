import "server-only";

import { notFound } from "next/navigation";
import jobsIndex from "@/data/jobs-index.json";
import { parseSelection } from "@/lib/pair";

const knownSlugs = new Set(jobsIndex.map(({ slug }) => slug));

export function requireCanonicalSelection(raw: string) {
  const selection = parseSelection(raw, knownSlugs);
  if (!selection.ok || !selection.isCanonical) notFound();
  return selection;
}
