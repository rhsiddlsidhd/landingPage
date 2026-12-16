import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

const stats = [
  {
    id: "A1",
    value: "약 4명 중 1명",
    source: "ILO Working Paper 140, p.43–44",
  },
  { id: "A3", value: "51%", countTo: 51, source: "제2025-2호" },
  { id: "A4", value: "94%", countTo: 94, source: "제2026-19호" },
  { id: "B1", value: "+7,800만", source: "Future of Jobs Report 2025, p.18" },
  {
    id: "B2",
    value: "1,100만 vs 900만",
    source: "Future of Jobs Report 2025, p.25",
  },
  { id: "B5", value: "+24.7만", source: "제2026-25호" },
];

test("serves the final values, sources, and A3 chart in the landing HTML", async ({
  request,
}) => {
  const response = await request.get("/");
  expect(response.ok()).toBe(true);
  // Exclude the serialized React payload so only the HTML counts.
  const html = (await response.text())
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  for (const { value, countTo, source } of stats) {
    if (countTo === undefined) {
      expect(html).toContain(`>${value}<`);
    } else {
      expect(html).toMatch(
        new RegExp(
          `<span[^>]* data-count-to="${countTo}"[^>]*>${countTo}</span>%</span>`,
        ),
      );
      // Screen readers get the final value only.
      expect(html).toContain(`<span class="sr-only">${value}</span>`);
    }
    expect(html).toContain(source);
  }

  const segments = [
    "AI가 일을 도와줄 여지가 큰 일자리 24%",
    "도와줄 여지가 작은 일자리 27%",
    "그 밖의 일자리 49%",
  ];
  expect(html).toContain(`role="img" aria-label="${segments.join(", ")}"`);
  for (const segment of segments) {
    expect(html).toContain(`>${segment}<`);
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

test("keeps both final percentages visible with reduced motion", async ({
  page,
}) => {
  await page.goto("/");
  const samples = await page.locator("#threat").evaluate(async (section) => {
    const a3 = section.querySelector('[data-stat-id="A3"] p [aria-hidden]');
    const a4 = section.querySelector('[data-stat-id="A4"] p [aria-hidden]');
    const values = new Set<string>();
    const sample = () => values.add(`${a3?.textContent}|${a4?.textContent}`);

    sample();
    section.scrollIntoView();
    const end = performance.now() + 1000;
    do {
      await new Promise<number>(requestAnimationFrame);
      sample();
    } while (performance.now() < end);

    return [...values];
  });
  expect(samples).toEqual(["51%|94%"]);
});

test.describe("with motion enabled", () => {
  test.use({ reducedMotion: "no-preference" });

  test("counts up when A3 enters view without changing the card height", async ({
    page,
  }) => {
    await page.goto("/");
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const card = page.locator('#threat [data-stat-id="A3"]');
    const number = card.locator("[data-count-to]");
    await expect(number).toHaveText("0");
    const initialHeight = await card.evaluate(
      (element) => element.getBoundingClientRect().height,
    );

    await card.evaluate((element) =>
      element.scrollIntoView({ block: "start", behavior: "instant" }),
    );
    await expect(number).toHaveText("51", { timeout: 3000 });
    const finalHeight = await card.evaluate(
      (element) => element.getBoundingClientRect().height,
    );
    expect(finalHeight).toBe(initialHeight);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("shows all six stat values", async ({ page }) => {
    await page.goto("/");
    for (const { id, value } of stats) {
      const number = page.locator(`[data-stat-id="${id}"] p`).first();
      await expect(number).toBeVisible();
      await expect(number).toContainText(value);
    }
  });
});
