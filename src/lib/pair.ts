import type {
  CanonicalSelection,
  SelectionParseResult,
  Slug,
} from "./types.ts";

export const MAX_SELECTED_JOBS = 3;

const SELECTION_SEPARATOR = "-vs-";
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED_TOKEN = /(?:^|-)vs(?:-|$)/;

// ADR-0016: 구분자로 쓰는 vs는 slug의 하이픈 단위 토큰에서 제외한다.
export function isSlug(value: string): value is Slug {
  return SLUG_PATTERN.test(value) && !RESERVED_TOKEN.test(value);
}

// Callers pass 1 to 3 distinct slugs; parseSelection checks raw input first.
export function canonicalSelection(slugs: readonly Slug[]): CanonicalSelection {
  return [...slugs].sort().join(SELECTION_SEPARATOR) as CanonicalSelection;
}

function jobsQuery(canonical: CanonicalSelection): string {
  return canonical.replaceAll(SELECTION_SEPARATOR, ",");
}

export function jobsPath(canonical: CanonicalSelection): string {
  return `/jobs?j=${jobsQuery(canonical)}`;
}

export function resultsPath(canonical: CanonicalSelection): string {
  return `/results/${canonical}`;
}

export function parseSelection(
  raw: string,
  known: ReadonlySet<string>,
  format: "internal" | "query" = "internal",
): SelectionParseResult {
  // Validate each query item before joining, so "a-vs-b" cannot stand in for "a,b".
  const slugs =
    format === "query"
      ? raw.split(",").map((slug) => slug.trim())
      : raw.split(SELECTION_SEPARATOR);
  if (!slugs.every(isSlug)) return { ok: false, reason: "malformed" };
  if (slugs.length < 1 || slugs.length > MAX_SELECTED_JOBS)
    return { ok: false, reason: "count" };
  if (new Set(slugs).size !== slugs.length)
    return { ok: false, reason: "duplicate" };
  if (slugs.some((slug) => !known.has(slug)))
    return { ok: false, reason: "unknown-slug" };

  const canonical = canonicalSelection(slugs);
  const normalized = format === "query" ? jobsQuery(canonical) : canonical;
  return { ok: true, slugs, canonical, isCanonical: raw === normalized };
}
