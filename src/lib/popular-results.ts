import jobsIndex from "../data/jobs-index.json" with { type: "json" };
import { canonicalPair, isSlug } from "./pair.ts";

const POPULAR_JOB_COUNT = 10;

export function getPopularResults() {
  const rankedJobs: readonly { slug: string; popularRank?: number }[] =
    jobsIndex;
  const popularJobs = rankedJobs
    .flatMap(({ slug, popularRank }) =>
      popularRank !== undefined && isSlug(slug) ? [{ slug, popularRank }] : [],
    )
    .sort((a, b) => a.popularRank - b.popularRank)
    .slice(0, POPULAR_JOB_COUNT);

  return popularJobs.flatMap(({ slug }, index) => [
    { pair: slug },
    ...popularJobs.slice(index + 1).map((other) => ({
      pair: canonicalPair([slug, other.slug]),
    })),
  ]);
}
