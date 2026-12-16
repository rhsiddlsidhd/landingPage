import type { PairParseResult, Slug } from "./types.ts";

const PAIR_SEPARATOR = "-vs-";
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED_TOKEN = /(?:^|-)vs(?:-|$)/;

// ADR-0016: 구분자로 쓰는 vs는 slug의 하이픈 단위 토큰에서 제외한다.
export function isSlug(value: string): value is Slug {
  return SLUG_PATTERN.test(value) && !RESERVED_TOKEN.test(value);
}

export function canonicalPair(slugs: readonly Slug[]): string {
  return [...slugs].sort().join(PAIR_SEPARATOR);
}

function jobsQuery(canonical: string): string {
  return canonical.replaceAll(PAIR_SEPARATOR, ",");
}

export function jobsPath(canonical: string): string {
  return `/jobs?j=${jobsQuery(canonical)}`;
}

export function resultsPath(canonical: string): string {
  return `/results/${canonical}`;
}

export function parsePair(
  raw: string,
  known: ReadonlySet<string>,
  format: "internal" | "query" = "internal",
): PairParseResult {
  // Validate each query item before joining, so "a-vs-b" cannot stand in for "a,b".
  const slugs =
    format === "query"
      ? raw.split(",").map((slug) => slug.trim())
      : raw.split(PAIR_SEPARATOR);
  if (!slugs.every(isSlug)) return { ok: false, reason: "malformed" };
  if (slugs.length < 1 || slugs.length > 3)
    return { ok: false, reason: "count" };
  if (new Set(slugs).size !== slugs.length)
    return { ok: false, reason: "duplicate" };
  if (slugs.some((slug) => !known.has(slug)))
    return { ok: false, reason: "unknown-slug" };

  const canonical = canonicalPair(slugs);
  const normalized = format === "query" ? jobsQuery(canonical) : canonical;
  return { ok: true, slugs, canonical, isCanonical: raw === normalized };
}
