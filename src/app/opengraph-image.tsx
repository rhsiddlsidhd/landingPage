import { ImageResponse } from "next/og";
import { loadOgFonts } from "@/components/og/og-fonts";
import { OG_COLORS, OG_SIZE, OgFrame } from "@/components/og/og-frame";
import jobsIndex from "@/data/jobs-index.json";
import { HERO_QUESTION } from "@/lib/hero-question";

// The landing image uses the hero question as alt text.
// Among OG images, only result images use formatResultTitle.
export const alt = HERO_QUESTION.join(" ");
export const size = OG_SIZE;
export const contentType = "image/png";

const popularJobs = jobsIndex
  .filter(({ popularRank }) => popularRank >= 1 && popularRank <= 3)
  .sort((a, b) => a.popularRank - b.popularRank);

export default async function LandingImage() {
  return new ImageResponse(
    <OgFrame>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 72,
            fontWeight: 700,
            lineHeight: 1.12,
          }}
        >
          {HERO_QUESTION.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
        <div style={{ fontSize: 36 }}>
          관심 직업 3개, 3분 만에 AI 영향도 비교
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {popularJobs.map(({ slug, name }) => (
            <div
              key={slug}
              style={{
                fontSize: 28,
                padding: "8px 20px",
                border: `2px solid ${OG_COLORS.accent}`,
                borderRadius: 999,
              }}
            >
              {name}
            </div>
          ))}
        </div>
      </div>
    </OgFrame>,
    { ...size, fonts: loadOgFonts() },
  );
}
