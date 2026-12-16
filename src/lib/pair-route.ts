import { jobsPath, parseSelection, resultsPath } from "./pair.ts";

type ResultRouteDecision =
  | { kind: "next" }
  | { kind: "not-found" }
  | { kind: "rewrite"; location: string }
  | { kind: "redirect"; location: string };

const RESULT_PATH = /^\/(vs|results)\/([^/]+)(\/opengraph-image)?\/?$/;

export function decideResultRoute(
  { pathname, searchParams }: Pick<URL, "pathname" | "searchParams">,
  known: ReadonlySet<string>,
): ResultRouteDecision {
  if (pathname === "/jobs") {
    const jobs = searchParams.getAll("j");
    const selection = parseSelection(jobs[0] ?? "", known, "query");
    if (!selection.ok) return { kind: "not-found" };
    if (!selection.isCanonical || jobs.length > 1) {
      const rest = new URLSearchParams(searchParams);
      rest.delete("j");
      const query = rest.toString();
      return {
        kind: "redirect",
        location: jobsPath(selection.canonical) + (query ? `&${query}` : ""),
      };
    }
    return { kind: "rewrite", location: resultsPath(selection.canonical) };
  }

  const match = RESULT_PATH.exec(pathname);
  if (!match) return { kind: "not-found" };

  const [, route, raw, image] = match;
  const selection = parseSelection(raw, known);
  if (!selection.ok) return { kind: "not-found" };
  if (route === "results") {
    return selection.isCanonical ? { kind: "next" } : { kind: "not-found" };
  }

  return {
    kind: "redirect",
    location: image
      ? `${resultsPath(selection.canonical)}${image}`
      : jobsPath(selection.canonical),
  };
}
