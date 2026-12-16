import { NextResponse, type NextRequest } from "next/server";

import jobs from "./data/jobs-index.json";
import { decidePairRoute } from "./lib/pair-route";

const knownSlugs = new Set(jobs.map(({ slug }) => slug));

// Invalid pairs are rewritten here so the app not-found renders with 404.
// Never create a route at this path.
const PAIR_NOT_FOUND_PATH = "/pair-not-found";

export function proxy(request: NextRequest) {
  const decision = decidePairRoute(request.nextUrl, knownSlugs);

  if (decision.kind === "not-found") {
    return NextResponse.rewrite(new URL(PAIR_NOT_FOUND_PATH, request.url), {
      headers: { "x-pair-check": "404" },
    });
  }

  if (decision.kind === "rewrite") {
    return NextResponse.rewrite(new URL(decision.location, request.url));
  }

  if (decision.kind === "redirect") {
    const headers = new Headers({ "x-pair-check": "308" });
    if (request.nextUrl.pathname === "/jobs") {
      headers.set("Cache-Control", "public, max-age=3600");
    }
    return NextResponse.redirect(new URL(decision.location, request.url), {
      status: 308,
      headers,
    });
  }

  return NextResponse.next();
}

export const config = { matcher: ["/jobs", "/vs/:path*", "/results/:path*"] };
