// SPIKE (#query-url): query-string result page, for measurement only. Do not merge.
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import jobsIndex from "@/data/jobs-index.json";
import { CompareResult } from "@/features/compare/result/compare-result";
import { getJobDetail } from "@/lib/job-data";
import { parsePair } from "@/lib/pair";
import { formatPairTitle } from "@/lib/pair-title";
import { SITE_URL } from "@/lib/site";

const knownSlugs = new Set(jobsIndex.map(({ slug }) => slug));

type Props = { searchParams: Promise<{ j?: string | string[] }> };

async function resolve(searchParams: Props["searchParams"]) {
  const { j } = await searchParams;
  const raw = (Array.isArray(j) ? j[0] : (j ?? "")).split(",").join("-vs-");
  const pair = parsePair(raw, knownSlugs);
  if (!pair.ok) notFound();
  const query = pair.canonical.split("-vs-").join(",");
  if (!pair.isCanonical) permanentRedirect(`/jobs-dynamic?j=${query}`);
  return { slugs: pair.slugs, query };
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { slugs, query } = await resolve(searchParams);
  const jobs = await Promise.all(slugs.map(getJobDetail));
  const title = formatPairTitle(jobs.map(({ name }) => name));
  return {
    title,
    robots: { index: false },
    alternates: { canonical: `/jobs-dynamic?j=${query}` },
    openGraph: {
      title,
      images: [{ url: new URL(`/jobs-dynamic/og?j=${query}`, SITE_URL).href }],
    },
  };
}

async function Result({ searchParams }: Props) {
  const { slugs, query } = await resolve(searchParams);
  const jobs = await Promise.all(slugs.map(getJobDetail));
  return (
    <CompareResult
      jobs={jobs}
      shareUrl={new URL(`/jobs-dynamic?j=${query}`, SITE_URL).href}
      shareTitle={formatPairTitle(jobs.map(({ name }) => name))}
    />
  );
}

export default function JobsPage(props: Props) {
  return (
    <Suspense>
      <Result {...props} />
    </Suspense>
  );
}
