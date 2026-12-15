import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { LOW_END_PROJECT } from "../playwright.config.ts";
import {
  calculateFrameStats,
  FRAME_P95_LIMIT_MS,
  MIN_FRAMES,
} from "./frame-stats.ts";

const SCROLL_DURATION_MS = 10_000;
const CPU_THROTTLE_RATE = 4;
const RESULTS_DIR = "perf-results";

async function applyCpuThrottle(page: Page, project: string) {
  if (project !== LOW_END_PROJECT) return null;

  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", {
    rate: CPU_THROTTLE_RATE,
  });
  return CPU_THROTTLE_RATE;
}

async function settleAtTop(page: Page) {
  await page.evaluate(async () => {
    window.scrollTo({ top: 0, behavior: "instant" });
    await document.fonts.ready;
  });
  await page.waitForLoadState("networkidle");
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        if (typeof window.requestIdleCallback === "function") {
          window.requestIdleCallback(() => resolve());
        } else {
          window.setTimeout(resolve, 200);
        }
      }),
  );
}

async function measureScroll(page: Page) {
  return page.evaluate(async (durationMs) => {
    const getBottom = () =>
      document.documentElement.scrollHeight - window.innerHeight;
    let bottom = getBottom();

    const timestamps = await new Promise<number[]>((resolve) => {
      const samples: number[] = [];
      function scrollFrame(timestamp: number) {
        const elapsed = timestamp - (samples[0] ?? timestamp);

        // Lazy content may change the scroll height during the run.
        if (samples.length > 0 && samples.length % 30 === 0) {
          bottom = getBottom();
        }
        if (elapsed <= durationMs) samples.push(timestamp);

        // Known limitation: per-frame window.scrollTo is scripted scroll, not a compositor touch gesture.
        window.scrollTo({
          top: bottom * Math.min(elapsed / durationMs, 1),
          behavior: "instant",
        });

        if (elapsed < durationMs) {
          requestAnimationFrame(scrollFrame);
        } else {
          resolve(samples);
        }
      }

      requestAnimationFrame(scrollFrame);
    });

    return {
      timestamps,
      reachedBottom: Math.abs(window.scrollY - getBottom()) <= 2,
    };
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
    const cpuThrottle = await applyCpuThrottle(page, project);
    const artifact = join(RESULTS_DIR, `${project}-${slug}`);
    await mkdir(RESULTS_DIR, { recursive: true });

    const response = await page.goto(url, { waitUntil: "load" });
    expect(response?.ok()).toBe(true);

    if (cpuThrottle === null) {
      testInfo.annotations.push({
        type: "limitation",
        description:
          "WebKit runs without CPU throttling. Frame time p95 is report-only.",
      });
    }

    await settleAtTop(page);
    const { timestamps, reachedBottom } = await measureScroll(page);
    const frameStats = calculateFrameStats(timestamps);
    const result = {
      url: page.url(),
      project,
      cpuThrottle,
      viewport: page.viewportSize(),
      durationMs: SCROLL_DURATION_MS,
      frameStats,
      reachedBottom,
      limitations: [
        "GPU",
        "Samsung Internet",
        "real iOS Safari",
        "thermal/memory",
        "scripted scroll, not touch gesture",
      ],
    };

    const resultPath = `${artifact}.json`;
    await writeFile(resultPath, `${JSON.stringify(result, null, 2)}\n`);
    await testInfo.attach("scroll performance", {
      path: resultPath,
      contentType: "application/json",
    });

    expect.soft(reachedBottom).toBe(true);
    expect.soft(frameStats.frames).toBeGreaterThanOrEqual(MIN_FRAMES);
    if (cpuThrottle !== null) {
      expect.soft(frameStats.p95).toBeLessThanOrEqual(FRAME_P95_LIMIT_MS);

      await settleAtTop(page);
      await browser.startTracing(page, {
        path: `${artifact}-trace.json`,
        categories: [
          "devtools.timeline",
          "disabled-by-default-devtools.timeline.frame",
        ],
      });
      try {
        await measureScroll(page);
      } finally {
        await browser.stopTracing();
      }
    }
  });
}

test("compares a doctor and a nurse from the landing page", async ({
  page,
}, testInfo) => {
  await applyCpuThrottle(page, testInfo.project.name);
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
    const option = compare.getByRole("option", { name, exact: true });
    await expect(async () => {
      await search.fill("", { timeout: 1_000 });
      await search.fill(name, { timeout: 1_000 });
      await expect(option).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
    await option.click();
    await expect(search).toHaveValue("");
  }

  await compare.getByRole("button", { name: "비교하기", exact: true }).click();
  await expect(page).toHaveURL(/\/vs\/doctor-vs-nurse$/);
  for (const name of ["의사", "간호사"]) {
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  }
});
