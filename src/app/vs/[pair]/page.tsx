import type { Metadata } from "next";
import { notFound, permanentRedirect, unstable_rethrow } from "next/navigation";
import { OG_SIZE } from "@/components/og/og-frame";
import jobsIndex from "@/data/jobs-index.json";
import { CompareResult } from "@/features/compare/result/compare-result";
import { getJobDetail } from "@/lib/job-data";
import { formatPairTitle } from "@/lib/pair-title";
import { parsePair } from "@/lib/pair";
import { getPopularPairs } from "@/lib/popular-pairs";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const knownSlugs = new Set(jobsIndex.map(({ slug }) => slug));

// Unlisted pairs also serve complete HTML on their first request.
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return getPopularPairs();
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
    const names = jobs.map(({ name }) => name);
    const title = formatPairTitle(names);
    const description = `${names.join(" · ")}의 평균 AI 영향도와 업무별 점수를 비교해 보세요.`;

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
            url: new URL(`${url}/opengraph-image`, SITE_URL).href,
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

export default async function ResultPage({ params }: PageProps<"/vs/[pair]">) {
  const { pair: raw } = await params;
  const { canonical, slugs } = validatePair(raw);
  const jobs = await Promise.all(slugs.map(getJobDetail));
  const shareUrl = new URL(`/vs/${canonical}`, SITE_URL).href;
  const shareTitle = formatPairTitle(jobs.map(({ name }) => name));

  return (
    <CompareResult jobs={jobs} shareUrl={shareUrl} shareTitle={shareTitle} />
  );
}
