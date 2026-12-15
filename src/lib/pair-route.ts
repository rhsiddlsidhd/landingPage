import { parsePair } from "./pair.ts";

type PairRouteDecision =
  | { kind: "next" }
  | { kind: "not-found" }
  | { kind: "redirect"; location: string };

// Metadata routes allowed under /vs/[pair]. Any other subpath is a 404, so
// adding a file such as twitter-image to that segment must extend this list.
// generateImageMetadata adds one image ID segment after the route name.
const PAIR_METADATA_ROUTES = ["opengraph-image"] as const;
const PAIR_PATH = new RegExp(
  `^/vs/([^/]+)(/(?:${PAIR_METADATA_ROUTES.join("|")})(?:/[^/]+)?)?/?$`,
);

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
