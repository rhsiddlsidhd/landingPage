import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

const stats = [
  {
    id: "A1",
    value: "약 4명 중 1명",
    source: "ILO Working Paper 140, p.43–44",
  },
  { id: "A3", value: "51%", source: "제2025-2호" },
  { id: "A4", value: "94%", source: "제2026-19호" },
  { id: "B1", value: "+7,800만", source: "Future of Jobs Report 2025, p.18" },
  {
    id: "B2",
    value: "1,100만 vs 900만",
    source: "Future of Jobs Report 2025, p.25",
  },
  { id: "B5", value: "+24.7만", source: "제2026-25호" },
];

test("serves the final values and sources in the landing HTML", async ({
  request,
}) => {
  const response = await request.get("/");
  expect(response.ok()).toBe(true);
  // Exclude the serialized React payload so only the HTML counts.
  const html = (await response.text()).replace(
    /<script\b[^>]*>[\s\S]*?<\/script>/gi,
    "",
  );
  for (const { value, source } of stats) {
    expect(html).toContain(`>${value}<`);
    expect(html).toContain(source);
  }
});

test("cites each stat and explains 업무 블록", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-stat-id]")).toHaveCount(stats.length);
  for (const { id, source } of stats) {
    await expect(page.locator(`[data-stat-id="${id}"] p cite`)).toContainText(
      source,
    );
  }
  await expect(page.locator("[data-shift-content] cite")).toHaveText(
    "Gmyrek 외(2025), ILO Working Paper 140, p.44",
  );
  await expect(page.locator("#concept")).toContainText("업무 블록");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("shows all six stat values", async ({ page }) => {
    await page.goto("/");
    for (const { id, value } of stats) {
      const card = page.locator(`[data-stat-id="${id}"]`);
      await expect(card.getByText(value, { exact: true })).toBeVisible();
    }
  });
});
