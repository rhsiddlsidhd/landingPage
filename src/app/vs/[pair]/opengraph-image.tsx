import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { loadOgFonts } from "@/components/og/og-fonts";
import { OG_COLORS, OG_SIZE, OgFrame } from "@/components/og/og-frame";
import jobsIndex from "@/data/jobs-index.json";
import { formatImpact, getImpactLabel } from "@/lib/impact-label";
import { getJobDetail } from "@/lib/job-data";
import { parsePair } from "@/lib/pair";
import { getPopularPairs } from "@/lib/popular-pairs";
import { SITE_NAME } from "@/lib/site";
import type { Slug } from "@/lib/types";

export const alt = "직업별 AI 영향도 비교";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return getPopularPairs();
}

const knownSlugs = new Set(jobsIndex.map(({ slug }) => slug));

export default async function PairImage({
  params,
}: {
  params: Promise<{ pair: string }>;
}) {
  const { pair: raw } = await params;
  const pair = parsePair(raw, knownSlugs);
  if (!pair.ok) notFound();

  const bytes = await renderPairPng([...pair.slugs].sort());
  return new Response(bytes, { headers: { "content-type": contentType } });
}

async function renderPairPng(slugs: readonly Slug[]) {
  "use cache";
  cacheLife("max");

  const jobs = await Promise.all(slugs.map(getJobDetail));
  const threeJobs = jobs.length === 3;

  const image = new ImageResponse(
    <OgFrame padding={64}>
      <div style={{ fontSize: 32, color: OG_COLORS.accent }}>{SITE_NAME}</div>
      <div style={{ fontSize: 64, fontWeight: 700, marginTop: 8 }}>
        AI 영향도 비교
      </div>
      <div style={{ display: "flex", gap: 24, marginTop: 48 }}>
        {jobs.map(({ slug, name, summaryImpact }) => (
          <div
            key={slug}
            style={{
              flex: 1,
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              padding: 24,
              borderTop: `4px solid ${OG_COLORS.accent}`,
            }}
          >
            <div
              style={{
                fontSize: threeJobs ? 32 : 36,
                fontWeight: 700,
                wordBreak: "keep-all",
                lineHeight: 1.2,
                ...(threeJobs ? { height: 80 } : {}),
                flexShrink: 0,
              }}
            >
              {name}
            </div>
            <div
              style={{ fontSize: 76, fontWeight: 700, color: OG_COLORS.accent }}
            >
              {formatImpact(summaryImpact)}
            </div>
            <div style={{ fontSize: 28 }}>
              {getImpactLabel(summaryImpact).label}
            </div>
          </div>
        ))}
      </div>
    </OgFrame>,
    { ...size, fonts: loadOgFonts() },
  );
  return image.arrayBuffer();
}
