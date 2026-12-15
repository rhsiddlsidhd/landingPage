import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { calculateFrameStats, FRAME_P95_LIMIT_MS } from "./frame-stats.ts";

const SCROLL_DURATION_MS = 10_000;
const CPU_THROTTLE_RATE = 4;
const RESULTS_DIR = "perf-results";

test.beforeEach(async ({ page }, testInfo) => {
  if (testInfo.project.name === "chromium-low") {
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", {
      rate: CPU_THROTTLE_RATE,
    });
  }
});

async function measureScroll(page: Page) {
  return page.evaluate((durationMs) => {
    const timestamps: number[] = [];
    window.scrollTo({ top: 0, behavior: "instant" });

    return new Promise<{ timestamps: number[]; reachedBottom: boolean }>(
      (resolve) => {
        function scrollFrame(timestamp: number) {
          const elapsed = timestamp - (timestamps[0] ?? timestamp);
          if (elapsed <= durationMs) timestamps.push(timestamp);

          // Lazy content may change the scroll height during the run.
          const bottom =
            document.documentElement.scrollHeight - window.innerHeight;
          window.scrollTo({
            top: bottom * Math.min(elapsed / durationMs, 1),
            behavior: "instant",
          });

          if (elapsed < durationMs) {
            requestAnimationFrame(scrollFrame);
          } else {
            resolve({
              timestamps,
              reachedBottom: Math.abs(window.scrollY - bottom) <= 2,
            });
          }
        }

        requestAnimationFrame(scrollFrame);
      },
    );
  }, SCROLL_DURATION_MS);
}

for (const { url, slug } of [
  { url: "/", slug: "home" },
  {
    url: "/vs/secondary-teacher-vs-software-developer",
    slug: "secondary-teacher-vs-software-developer",
  },
]) {
  test(`scrolls ${url} to the bottom in 10 seconds`, async ({
    page,
    browser,
  }, testInfo) => {
    const project = testInfo.project.name;
    const chromiumLow = project === "chromium-low";
    const artifact = join(RESULTS_DIR, `${project}-${slug}`);
    await mkdir(RESULTS_DIR, { recursive: true });

    const response = await page.goto(url, { waitUntil: "load" });
    expect(response?.ok()).toBe(true);

    if (chromiumLow) {
      await browser.startTracing(page, { path: `${artifact}-trace.json` });
    } else {
      testInfo.annotations.push({
        type: "limitation",
        description:
          "WebKit runs without CPU throttling. Frame times are report-only.",
      });
    }

    const { timestamps, reachedBottom } = await measureScroll(page).finally(
      async () => {
        if (chromiumLow) await browser.stopTracing();
      },
    );
    const frameStats = calculateFrameStats(timestamps);
    const result = {
      url: page.url(),
      project,
      cpuThrottle: chromiumLow ? CPU_THROTTLE_RATE : null,
      viewport: page.viewportSize(),
      durationMs: SCROLL_DURATION_MS,
      frameStats,
      reachedBottom,
      limitations: [
        "GPU",
        "Samsung Internet",
        "real iOS Safari",
        "thermal/memory",
      ],
    };

    const resultPath = `${artifact}.json`;
    await writeFile(resultPath, `${JSON.stringify(result, null, 2)}\n`);
    await testInfo.attach("scroll performance", {
      path: resultPath,
      contentType: "application/json",
    });

    expect(reachedBottom).toBe(true);
    expect(frameStats.frames).toBeGreaterThan(0);
    if (chromiumLow) {
      expect(frameStats.p95).toBeLessThanOrEqual(FRAME_P95_LIMIT_MS);
    }
  });
}

test("compares a doctor and a nurse from the landing page", async ({
  page,
}) => {
  await page.goto("/");
  const compare = page.getByRole("region", {
    name: "그럼 네 진로는?",
    exact: true,
  });
  await compare.scrollIntoViewIfNeeded();

  const search = compare.getByRole("combobox", {
    name: "직업 검색",
    exact: true,
  });
  await expect(search).toHaveAttribute(
    "placeholder",
    "직업명, 별칭, 초성으로 검색",
  );
  for (const name of ["의사", "간호사"]) {
    await search.fill(name);
    await compare.getByRole("option", { name, exact: true }).click();
  }

  await compare.getByRole("button", { name: "비교하기", exact: true }).click();
  await expect(page).toHaveURL(/\/vs\/doctor-vs-nurse$/);
  for (const name of ["의사", "간호사"]) {
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  }
});
