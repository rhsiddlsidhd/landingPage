import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import jobsIndex from "@/data/jobs-index.json";
import { formatImpact, getImpactLabel } from "@/lib/impact-label";
import { getJobDetail } from "@/lib/job-data";
import { parsePair } from "@/lib/pair";
import { SITE_NAME } from "@/lib/site";

export const alt = "직업별 AI 영향도 비교";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const knownSlugs = new Set(jobsIndex.map(({ slug }) => slug));
const regular = readFile(
  join(process.cwd(), "assets/og/pretendard-og-regular.otf"),
);
const bold = readFile(join(process.cwd(), "assets/og/pretendard-og-bold.otf"));

export default async function PairImage({
  params,
}: {
  params: Promise<{ pair: string }>;
}) {
  const { pair: raw } = await params;
  const pair = parsePair(raw, knownSlugs);
  if (!pair.ok) notFound();
  const jobs = await Promise.all(pair.slugs.map(getJobDetail));

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 64,
        backgroundColor: "#0a0a0a",
        color: "#ffffff",
        fontFamily: "OG Sans",
      }}
    >
      <div style={{ fontSize: 32, color: "#c6ff00" }}>{SITE_NAME}</div>
      <div style={{ fontSize: 64, fontWeight: 700, marginTop: 8 }}>
        AI 영향도 비교
      </div>
      <div style={{ display: "flex", gap: 24, marginTop: 48 }}>
        {jobs.map(({ slug, name, summaryImpact }) => (
          <div
            key={slug}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              padding: 24,
              borderTop: "4px solid #c6ff00",
            }}
          >
            <div style={{ fontSize: 36, fontWeight: 700 }}>{name}</div>
            <div style={{ fontSize: 76, fontWeight: 700, color: "#c6ff00" }}>
              {formatImpact(summaryImpact)}
            </div>
            <div style={{ fontSize: 28 }}>
              {getImpactLabel(summaryImpact).label}
            </div>
          </div>
        ))}
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "OG Sans", data: await regular, weight: 400 },
        { name: "OG Sans", data: await bold, weight: 700 },
      ],
    },
  );
}
