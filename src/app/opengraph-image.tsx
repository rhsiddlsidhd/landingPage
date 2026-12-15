import { ImageResponse } from "next/og";
import { loadOgFonts } from "@/components/og/og-fonts";
import { OG_COLORS, OG_SIZE, OgFrame } from "@/components/og/og-frame";
import { SITE_NAME } from "@/lib/site";

export const alt = SITE_NAME;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function LandingImage() {
  return new ImageResponse(
    <OgFrame padding={80} gap={24}>
      <div style={{ fontSize: 88, fontWeight: 700, color: OG_COLORS.accent }}>
        {SITE_NAME}
      </div>
      <div style={{ fontSize: 44 }}>관심 직업의 AI 영향도를 비교해 보세요</div>
    </OgFrame>,
    { ...size, fonts: loadOgFonts() },
  );
}
