import type { Metadata } from "next";
import { notFound, permanentRedirect, unstable_rethrow } from "next/navigation";
import { metadata as rootMetadata } from "@/app/layout";
import jobsIndex from "@/data/jobs-index.json";
import { CompareResult } from "@/features/compare/result/compare-result";
import { getJobDetail } from "@/lib/job-data";
import { canonicalPair, isSlug, parsePair } from "@/lib/pair";

const POPULAR_JOB_COUNT = 6;
const knownSlugs = new Set(jobsIndex.map(({ slug }) => slug));

// Unlisted pairs also serve complete HTML on their first request.
export const ensureStatic = "navigation";

export function generateStaticParams() {
  const rankedJobs: readonly { slug: string; popularRank?: number }[] =
    jobsIndex;
  const popularJobs = rankedJobs
    .flatMap(({ slug, popularRank }) =>
      popularRank !== undefined && isSlug(slug) ? [{ slug, popularRank }] : [],
    )
    .sort((a, b) => a.popularRank - b.popularRank)
    .slice(0, POPULAR_JOB_COUNT);

  return popularJobs.flatMap(({ slug }, index) =>
    popularJobs.slice(index + 1).map((other) => ({
      pair: canonicalPair([slug, other.slug]),
    })),
  );
}

function validatePair(raw: string) {
  const pair = parsePair(raw, knownSlugs);
  if (!pair.ok) notFound();
  if (!pair.isCanonical) permanentRedirect(`/vs/${pair.canonical}`);
  return pair;
}

export async function generateMetadata({
  params,
}: PageProps<"/vs/[pair]">): Promise<Metadata> {
  const { pair: raw } = await params;
  const { canonical, slugs } = validatePair(raw);
  const url = `/vs/${canonical}`;
  const alternates = { canonical: url };

  try {
    const jobs = await Promise.all(slugs.map(getJobDetail));
    const names = jobs.map(({ name }) => name).join(" · ");
    const title = `${names} AI 영향도 비교`;
    const description = `${names}의 평균 AI 영향도와 업무별 점수를 비교해 보세요.`;

    return {
      title,
      description,
      alternates,
      openGraph: {
        type: "website",
        locale: "ko_KR",
        url,
        siteName: "AI 시대, 내 직업은?",
        title,
        description,
      },
      twitter: { card: "summary", title, description },
    };
  } catch (error) {
    unstable_rethrow(error);
    // Let the page's error boundary handle the failed detail read.
    return { alternates };
  }
}

export default async function ResultPage({ params }: PageProps<"/vs/[pair]">) {
  const { pair: raw } = await params;
  const { canonical, slugs } = validatePair(raw);
  const jobs = await Promise.all(slugs.map(getJobDetail));
  const shareUrl = new URL(
    `/vs/${canonical}`,
    rootMetadata.metadataBase ?? undefined,
  ).href;
  const shareTitle = `${jobs.map(({ name }) => name).join(" · ")} AI 영향도 비교`;

  return (
    <CompareResult jobs={jobs} shareUrl={shareUrl} shareTitle={shareTitle} />
  );
}
