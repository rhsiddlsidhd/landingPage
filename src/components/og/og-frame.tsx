import type { ReactNode } from "react";

export const OG_COLORS = {
  background: "#0a0a0a",
  text: "#ffffff",
  accent: "#c6ff00",
};

export const OG_SIZE = { width: 1200, height: 630 };

export function OgFrame({
  children,
  padding,
  gap,
}: {
  children: ReactNode;
  padding: number;
  gap?: number;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding,
        ...(gap === undefined ? {} : { gap }),
        backgroundColor: OG_COLORS.background,
        color: OG_COLORS.text,
        fontFamily: "OG Sans",
      }}
    >
      {children}
    </div>
  );
}
