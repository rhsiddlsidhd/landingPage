import jobsIndex from "../data/jobs-index.json" with { type: "json" };
import { canonicalSelection, isSlug } from "./pair.ts";

const POPULAR_JOB_COUNT = 10;

export function getPopularResults() {
  const popularJobs = jobsIndex
    .flatMap(({ slug, popularRank }) =>
      isSlug(slug) ? [{ slug, popularRank }] : [],
    )
    .sort((a, b) => a.popularRank - b.popularRank)
    .slice(0, POPULAR_JOB_COUNT);

  return popularJobs.flatMap(({ slug }, index) => [
    { pair: canonicalSelection([slug]) },
    ...popularJobs.slice(index + 1).map((other) => ({
      pair: canonicalSelection([slug, other.slug]),
    })),
  ]);
}
