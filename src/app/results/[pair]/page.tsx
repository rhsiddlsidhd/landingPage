import type { Metadata } from "next";
import { notFound, unstable_rethrow } from "next/navigation";
import { OG_SIZE } from "@/components/og/og-frame";
import jobsIndex from "@/data/jobs-index.json";
import { CompareResult } from "@/features/compare/result/compare-result";
import { getJobDetail } from "@/lib/job-data";
import { formatResultTitle } from "@/lib/pair-title";
import { jobsPath, parseSelection, resultsPath } from "@/lib/pair";
import { getPopularResults } from "@/lib/popular-results";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const knownSlugs = new Set(jobsIndex.map(({ slug }) => slug));

// Unlisted results also serve complete HTML on their first request.
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return getPopularResults();
}

function validateSelection(raw: string) {
  const selection = parseSelection(raw, knownSlugs);
  if (!selection.ok || !selection.isCanonical) notFound();
  return selection;
}

export async function generateMetadata({
  params,
}: PageProps<"/results/[pair]">): Promise<Metadata> {
  const { pair: raw } = await params;
  const { canonical, slugs } = validateSelection(raw);
  const url = jobsPath(canonical);
  const alternates = { canonical: url };

  try {
    const jobs = await Promise.all(slugs.map(getJobDetail));
    const names = jobs.map(({ name }) => name);
    const title = formatResultTitle(names);
    const description =
      names.length === 1
        ? `${names[0]}의 평균 AI 영향도와 업무별 점수를 확인해 보세요.`
        : `${names.join(" · ")}의 평균 AI 영향도와 업무별 점수를 비교해 보세요.`;

    return {
      title,
      description,
      alternates,
      openGraph: {
        type: "website",
        locale: "ko_KR",
        url,
        siteName: SITE_NAME,
        title,
        description,
        images: [
          {
            url: new URL(`${resultsPath(canonical)}/opengraph-image`, SITE_URL)
              .href,
            alt: title,
            type: "image/png",
            ...OG_SIZE,
          },
        ],
      },
      twitter: { card: "summary_large_image", title, description },
    };
  } catch (error) {
    unstable_rethrow(error);
    // Let the page's error boundary handle the failed detail read.
    return { alternates };
  }
}

export default async function ResultPage({
  params,
}: PageProps<"/results/[pair]">) {
  const { pair: raw } = await params;
  const { canonical, slugs } = validateSelection(raw);
  const jobs = await Promise.all(slugs.map(getJobDetail));
  const shareUrl = new URL(jobsPath(canonical), SITE_URL).href;
  const shareTitle = formatResultTitle(jobs.map(({ name }) => name));

  return (
    <CompareResult jobs={jobs} shareUrl={shareUrl} shareTitle={shareTitle} />
  );
}
