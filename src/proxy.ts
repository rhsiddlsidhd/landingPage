import { NextResponse, type NextRequest } from "next/server";

import jobs from "./data/jobs-index.json";
import { decidePairRoute } from "./lib/pair-route";

const knownSlugs = new Set(jobs.map(({ slug }) => slug));

// Invalid pairs are rewritten here so the app not-found renders with 404.
// Never create a route at this path.
const PAIR_NOT_FOUND_PATH = "/pair-not-found";

export function proxy(request: NextRequest) {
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

export const config = { matcher: "/vs/:path*" };
