import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI 시대, 내 직업은?",
  description: "AI와 일자리 스크롤 스토리텔링 랜딩페이지",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
