import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { loadOgFonts } from "@/components/og/og-fonts";
import { OG_COLORS, OG_SIZE, OgFrame } from "@/components/og/og-frame";
import jobsIndex from "@/data/jobs-index.json";
import { impactBarPercent } from "@/lib/impact-bar";
import {
  formatImpact,
  getImpactLabel,
  SUMMARY_BASIS_NOTE,
} from "@/lib/impact-label";
import { getJobDetail } from "@/lib/job-data";
import { formatResultTitle } from "@/lib/pair-title";
import { parseSelection } from "@/lib/pair";
import { getPopularResults } from "@/lib/popular-results";
import type { Slug } from "@/lib/types";

export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return getPopularResults();
}

const knownSlugs = new Set(jobsIndex.map(({ slug }) => slug));

export default async function ResultImage({
  params,
}: {
  params: Promise<{ pair: string }>;
}) {
  const { pair: raw } = await params;
  const selection = parseSelection(raw, knownSlugs);
  if (!selection.ok || !selection.isCanonical) notFound();

  const bytes = await renderResultPng(selection.slugs);
  return new Response(bytes, { headers: { "content-type": contentType } });
}

async function renderResultPng(slugs: readonly Slug[]) {
  "use cache";
  cacheLife("max");

  const jobs = await Promise.all(slugs.map(getJobDetail));
  const threeJobs = jobs.length === 3;
  const title = formatResultTitle(jobs.map(({ name }) => name));

  const image = new ImageResponse(
    <OgFrame sourcePrefix={`${SUMMARY_BASIS_NOTE} · `}>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div
          style={{
            fontSize: threeJobs && title.length > 30 ? 48 : 56,
            fontWeight: 700,
            wordBreak: "keep-all",
            lineHeight: 1.12,
          }}
        >
          {title}
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          {jobs.map(({ slug, name, summaryImpact }) => {
            const barPercent = impactBarPercent(summaryImpact);
            return (
              <div
                key={slug}
                style={{
                  flex: 1,
                  minWidth: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  padding: 20,
                  border: "2px solid #262626",
                  borderRadius: 16,
                }}
              >
                <div
                  style={{
                    fontSize: threeJobs ? 32 : 36,
                    fontWeight: 700,
                    wordBreak: "keep-all",
                    lineHeight: 1.2,
                  }}
                >
                  {name}
                </div>
                <div
                  style={{
                    fontSize: 76,
                    fontWeight: 700,
                    lineHeight: 1,
                    color: OG_COLORS.accent,
                  }}
                >
                  {formatImpact(summaryImpact)}
                </div>
                <div style={{ fontSize: 28 }}>
                  {getImpactLabel(summaryImpact).label}
                </div>
                <div
                  style={{
                    display: "flex",
                    width: "100%",
                    height: 12,
                    borderRadius: 6,
                    overflow: "hidden",
                    backgroundColor: "#262626",
                    marginTop: 8,
                  }}
                >
                  {barPercent > 0 && (
                    <div
                      style={{
                        width: `${barPercent}%`,
                        height: "100%",
                        borderRadius: 6,
                        backgroundColor: OG_COLORS.accent,
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </OgFrame>,
    { ...size, fonts: loadOgFonts() },
  );
  return image.arrayBuffer();
}
