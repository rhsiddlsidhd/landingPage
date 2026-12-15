import { parsePair } from "./pair.ts";

type PairRouteDecision =
  | { kind: "next" }
  | { kind: "not-found" }
  | { kind: "redirect"; location: string };

// generateImageMetadata adds one image ID segment after opengraph-image.
const PAIR_PATH = /^\/vs\/([^/]+)(\/opengraph-image(?:\/[^/]+)?)?\/?$/;

export function decidePairRoute(
  pathname: string,
  known: ReadonlySet<string>,
): PairRouteDecision {
  const match = PAIR_PATH.exec(pathname);
  if (!match) return { kind: "not-found" };

  const [, raw, suffix = ""] = match;
  const pair = parsePair(raw, known);
  if (!pair.ok) return { kind: "not-found" };
  if (pair.isCanonical) return { kind: "next" };

  return { kind: "redirect", location: `/vs/${pair.canonical}${suffix}` };
}
