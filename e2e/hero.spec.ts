import { errors, expect, test, type Page } from "@playwright/test";
import { LOW_END_PROJECT } from "../playwright.config.ts";
import { serverHtml } from "./server-html.ts";

const subtitle = "관심 직업 3개, 3분 만에 AI 영향도를 비교해 봐.";
const ctaName = "바로 비교하기";

async function startScene(page: Page) {
  await page.waitForLoadState("load");
  await page.waitForLoadState("networkidle");
  const dispatch = () =>
    page.evaluate(() => window.dispatchEvent(new Event("pointerdown")));
  await dispatch();
  try {
    await page
      .locator("#scene-sections canvas")
      .waitFor({ state: "attached", timeout: 2_000 });
  } catch (error) {
    if (!(error instanceof errors.TimeoutError)) throw error;
    await dispatch();
  }
}

test.describe("hero copy", () => {
  test.use({ reducedMotion: "reduce" });

  test("renders the heading, subtitle, and CTA in the server HTML", async ({
    request,
  }) => {
    const html = await serverHtml(request, "/");

    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain(subtitle);
    expect(html).toContain(ctaName);
  });

  test("keeps the subtitle and CTA fully in the mobile viewport", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByText(subtitle, { exact: true })).toBeInViewport({
      ratio: 1,
    });
    await expect(
      page.getByRole("link", { name: ctaName, exact: true }),
    ).toBeInViewport({ ratio: 1 });
  });
});

test.describe("hero performance", () => {
  test.use({ reducedMotion: "no-preference" });

  test("keeps the hero heading as the LCP element", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== LOW_END_PROJECT,
      "Requires Chromium LCP support",
    );
    await page.goto("/", { waitUntil: "load" });

    const lcp = await page.evaluate(
      () =>
        new Promise<{ inHeading: boolean; tagName: string } | null>(
          (resolve) => {
            let lastEntry: PerformanceEntry | undefined;
            const observer = new PerformanceObserver((list) => {
              lastEntry = list.getEntries().at(-1);
            });
            observer.observe({
              type: "largest-contentful-paint",
              buffered: true,
            });

            window.setTimeout(() => {
              const entry = (observer.takeRecords().at(-1) ?? lastEntry) as
                LargestContentfulPaint | undefined;
              observer.disconnect();
              const element = entry?.element;
              resolve(
                element
                  ? {
                      inHeading: element.closest("#hero-heading") !== null,
                      tagName: element.tagName,
                    }
                  : null,
              );
            }, 1_500);
          },
        ),
    );

    expect(lcp?.inHeading).toBe(true);
    expect(lcp?.tagName).not.toBe("IMG");
  });

  test("keeps hero positions stable as the canvas replaces the static image", async ({
    page,
  }, testInfo) => {
    // Exercise canvas attachment even on runners with only two CPU cores.
    await page.addInitScript(() => {
      Object.defineProperties(navigator, {
        deviceMemory: { value: 4 },
        hardwareConcurrency: { value: 4 },
      });
    });
    await page.goto("/", { waitUntil: "load" });
    // Take the baseline after fonts settle so only scene attach can move it.
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const heading = page.locator("#hero-heading");
    const cta = page.getByRole("link", { name: ctaName, exact: true });
    const [headingBefore, ctaBefore] = await Promise.all([
      heading.boundingBox(),
      cta.boundingBox(),
    ]);

    const stopObserving = await page.evaluateHandle(() => {
      if (!PerformanceObserver.supportedEntryTypes.includes("layout-shift")) {
        return null;
      }

      let cls = 0;
      const addShifts = (entries: PerformanceEntry[]) => {
        for (const entry of entries) {
          const shift = entry as PerformanceEntry & {
            hadRecentInput: boolean;
            value: number;
          };
          if (!shift.hadRecentInput) cls += shift.value;
        }
      };
      const observer = new PerformanceObserver((list) => {
        addShifts(list.getEntries());
      });
      observer.observe({ type: "layout-shift", buffered: true });

      return () => {
        addShifts(observer.takeRecords());
        observer.disconnect();
        return cls;
      };
    });

    await startScene(page);
    await page
      .locator("#scene-sections canvas")
      .waitFor({ state: "attached", timeout: 15_000 });
    await page.waitForTimeout(1_000);

    const cls = await stopObserving.evaluate((finish) => finish?.() ?? null);
    const [headingAfter, ctaAfter] = await Promise.all([
      heading.boundingBox(),
      cta.boundingBox(),
    ]);

    if (cls === null && testInfo.project.name !== LOW_END_PROJECT) {
      testInfo.annotations.push({
        type: "limitation",
        description: "The browser does not expose layout-shift entries.",
      });
    } else {
      expect(cls).toBeLessThanOrEqual(0.1);
    }

    expect(
      Math.abs((headingAfter?.y ?? NaN) - (headingBefore?.y ?? NaN)),
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs((ctaAfter?.y ?? NaN) - (ctaBefore?.y ?? NaN)),
    ).toBeLessThanOrEqual(1);
  });
});
