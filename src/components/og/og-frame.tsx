import type { ReactNode } from "react";
import { SITE_NAME } from "@/lib/site";

export const OG_COLORS = {
  background: "#0a0a0a",
  text: "#ffffff",
  accent: "#c6ff00",
  secondary: "#a3a3a3",
};

export const OG_SIZE = { width: 1200, height: 630 };

export function OgFrame({
  children,
  sourcePrefix = "",
}: {
  children: ReactNode;
  sourcePrefix?: string;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "65px 100px",
        backgroundColor: OG_COLORS.background,
        color: OG_COLORS.text,
        fontFamily: "OG Sans",
      }}
    >
      <div style={{ fontSize: 28, color: OG_COLORS.accent }}>{SITE_NAME}</div>
      {children}
      <div style={{ fontSize: 20, color: OG_COLORS.secondary }}>
        {`${sourcePrefix}AI 영향도: Gmyrek 외(2025), ILO WP140 · CC BY 4.0`}
      </div>
    </div>
  );
}
