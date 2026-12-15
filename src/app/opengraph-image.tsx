import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

export const alt = SITE_NAME;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const regular = readFile(
  join(process.cwd(), "assets/og/pretendard-og-regular.otf"),
);
const bold = readFile(join(process.cwd(), "assets/og/pretendard-og-bold.otf"));

export default async function LandingImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        gap: 24,
        backgroundColor: "#0a0a0a",
        color: "#ffffff",
        fontFamily: "OG Sans",
      }}
    >
      <div style={{ fontSize: 88, fontWeight: 700, color: "#c6ff00" }}>
        {SITE_NAME}
      </div>
      <div style={{ fontSize: 44 }}>관심 직업의 AI 영향도를 비교해 보세요</div>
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
