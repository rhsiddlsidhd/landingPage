import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("OG colors and viewport theme color match the CSS brand tokens", () => {
  const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");
  const ogFrame = readFileSync(
    new URL("../components/og/og-frame.tsx", import.meta.url),
    "utf8",
  );
  const layout = readFileSync(new URL("./layout.tsx", import.meta.url), "utf8");
  const ogColors = ogFrame.match(
    /export const OG_COLORS\s*=\s*\{([^}]*)\}/,
  )?.[1];
  const viewport = layout.match(
    /export const viewport:\s*Viewport\s*=\s*\{([^}]*)\}/,
  )?.[1];
  assert.ok(ogColors, "Missing OG_COLORS");
  assert.ok(viewport, "Missing viewport metadata");

  for (const [source, property, token] of [
    [ogColors, "background", "ink"],
    [ogColors, "text", "paper"],
    [ogColors, "accent", "lime"],
    [ogColors, "secondary", "dark-secondary"],
    [viewport, "themeColor", "ink"],
  ]) {
    const expected = css.match(
      new RegExp(`--color-${token}:\\s*(#[\\da-fA-F]{6});`),
    )?.[1];
    assert.ok(expected, `Missing --color-${token}`);
    const actual = source.match(
      new RegExp(`\\b${property}:\\s*["'](#[\\da-fA-F]{6})["']`),
    )?.[1];
    assert.equal(actual?.toLowerCase(), expected.toLowerCase(), property);
  }
});
