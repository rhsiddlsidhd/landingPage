import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { SiteHeader } from "@/components/header/site-header";
import "./globals.css";

const title = "AI 시대, 내 직업은?";
const description = "AI와 일자리 스크롤 스토리텔링 랜딩페이지";

export const metadata: Metadata = {
  metadataBase: new URL("https://ai-jobs-vs.vercel.app"),
  title,
  description,
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: title,
    title,
    description,
  },
  twitter: {
    card: "summary",
    title,
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>
        <SiteHeader />
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
