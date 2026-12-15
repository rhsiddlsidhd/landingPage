import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { SiteHeader } from "@/components/header/site-header";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const description = "AI와 일자리 스크롤 스토리텔링 랜딩페이지";

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  title: SITE_NAME,
  description,
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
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
