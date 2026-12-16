import { NextResponse, type NextRequest } from "next/server";

import jobs from "./data/jobs-index.json";
import { decidePairRoute } from "./lib/pair-route";

const knownSlugs = new Set(jobs.map(({ slug }) => slug));

// Invalid pairs are rewritten here so the app not-found renders with 404.
// Never create a route at this path.
const PAIR_NOT_FOUND_PATH = "/pair-not-found";

// SPIKE (#query-url): serve /jobs?j=a,b from the prerendered /vs/a-vs-b.
function jobsQuery(request: NextRequest) {
  const j = request.nextUrl.searchParams.get("j") ?? "";
  const raw = j.split(",").join("-vs-");
  const decision = decidePairRoute(`/vs/${raw}`, knownSlugs);
  if (decision.kind === "not-found") {
    return NextResponse.rewrite(new URL(PAIR_NOT_FOUND_PATH, request.url));
  }
  if (decision.kind === "redirect") {
    const target = request.nextUrl.clone();
    target.search = `?j=${decision.location.slice(4).split("-vs-").join(",")}`;
    return NextResponse.redirect(target, 308);
  }
  const target = request.nextUrl.clone();
  target.pathname = `/vs/${raw}`;
  target.search = "";
  return NextResponse.rewrite(target);
}

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/jobs") return jobsQuery(request);
  const decision = decidePairRoute(request.nextUrl.pathname, knownSlugs);

  if (decision.kind === "not-found") {
    return NextResponse.rewrite(new URL(PAIR_NOT_FOUND_PATH, request.url), {
      headers: { "x-pair-check": "404" },
    });
  }

  if (decision.kind === "redirect") {
    const target = request.nextUrl.clone();
    target.pathname = decision.location;

    return NextResponse.redirect(target, {
      status: 308,
      headers: { "x-pair-check": "308" },
    });
  }

  return NextResponse.next();
}

export const config = { matcher: ["/vs/:path*", "/jobs"] };
