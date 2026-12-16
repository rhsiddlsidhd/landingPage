import { jobsPath, parsePair, resultsPath } from "./pair.ts";

type PairRouteDecision =
  | { kind: "next" }
  | { kind: "not-found" }
  | { kind: "rewrite"; location: string }
  | { kind: "redirect"; location: string };

const PAIR_PATH = /^\/(vs|results)\/([^/]+)(\/opengraph-image)?\/?$/;

export function decidePairRoute(
  { pathname, searchParams }: Pick<URL, "pathname" | "searchParams">,
  known: ReadonlySet<string>,
): PairRouteDecision {
  if (pathname === "/jobs") {
    const pair = parsePair(searchParams.get("j") ?? "", known, "query");
    if (!pair.ok) return { kind: "not-found" };
    if (!pair.isCanonical || searchParams.size !== 1) {
      return { kind: "redirect", location: jobsPath(pair.canonical) };
    }
    return { kind: "rewrite", location: resultsPath(pair.canonical) };
  }

  const match = PAIR_PATH.exec(pathname);
  if (!match) return { kind: "not-found" };

  const [, route, raw, image] = match;
  const pair = parsePair(raw, known);
  if (!pair.ok) return { kind: "not-found" };
  if (route === "results") {
    return pair.isCanonical ? { kind: "next" } : { kind: "not-found" };
  }

  return {
    kind: "redirect",
    location: image
      ? `${resultsPath(pair.canonical)}${image}`
      : jobsPath(pair.canonical),
  };
}
