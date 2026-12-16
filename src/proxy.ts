import { NextResponse, type NextRequest } from "next/server";

import jobs from "./data/jobs-index.json";
import { decideResultRoute } from "./lib/pair-route";

const knownSlugs = new Set(jobs.map(({ slug }) => slug));

// Invalid selections are rewritten here so the app not-found renders with 404.
// Never create a route at this path.
const NOT_FOUND_REWRITE_PATH = "/pair-not-found";

export function proxy(request: NextRequest) {
  const decision = decideResultRoute(request.nextUrl, knownSlugs);

  if (decision.kind === "not-found") {
    return NextResponse.rewrite(new URL(NOT_FOUND_REWRITE_PATH, request.url), {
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
