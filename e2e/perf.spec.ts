import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { errors, expect, test, type Page } from "@playwright/test";
import { LOW_END_PROJECT } from "../playwright.config.ts";
import { tierConfig } from "../src/three/tier-config.ts";
import {
  calculateFrameStats,
  FRAME_P95_LIMIT_MS,
  MIN_FRAMES,
} from "./frame-stats.ts";

const SCROLL_DURATION_MS = 10_000;
const CPU_THROTTLE_RATE = 4;
const RESULTS_DIR = "perf-results";
const SCENE_CANVAS = "#scene-sections canvas";
const HERO_FALLBACK = "#hero img[src='/fallback/hero-720.webp']";

async function startScene(page: Page) {
  await page.waitForLoadState("load");
  await page.waitForLoadState("networkidle");
  const dispatch = () =>
    page.evaluate(() => window.dispatchEvent(new Event("pointerdown")));
  await dispatch();
  try {
    await page
      .locator(SCENE_CANVAS)
      .waitFor({ state: "attached", timeout: 2_000 });
  } catch (error) {
    if (!(error instanceof errors.TimeoutError)) throw error;
    await dispatch();
  }
}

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

for (const { url, slug, requestedTier, hardware } of [
  { url: "/", slug: "home" },
  { url: "/", slug: "home-3d-tier1", requestedTier: 1, hardware: 4 },
  { url: "/", slug: "home-3d-tier2", requestedTier: 2, hardware: 6 },
  { url: "/", slug: "home-3d-tier3", requestedTier: 3, hardware: 8 },
  {
    url: "/vs/secondary-teacher-vs-software-developer",
    slug: "secondary-teacher-vs-software-developer",
  },
]) {
  const home3d = requestedTier !== undefined;
  const scenario = home3d ? `${url} (home-3d tier ${requestedTier})` : url;
  test(`scrolls ${scenario} to the bottom in 10 seconds`, async ({
    page,
    browser,
  }, testInfo) => {
    const project = testInfo.project.name;
    const cpuThrottle = await applyCpuThrottle(page, project);
    const artifact = join(RESULTS_DIR, `${project}-${slug}`);
    await mkdir(RESULTS_DIR, { recursive: true });

    if (slug === "home") {
      // Tier 0 skips the 3D chunk (ADR-0007/F-22) while CSS motion stays enabled.
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "deviceMemory", { value: 2 });
      });
    } else if (hardware !== undefined) {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.addInitScript((value) => {
        Object.defineProperty(navigator, "deviceMemory", { get: () => value });
        Object.defineProperty(navigator, "hardwareConcurrency", {
          get: () => value,
        });
      }, hardware);
    }
    const response = await page.goto(url, { waitUntil: "load" });
    expect(response?.ok()).toBe(true);

    if (cpuThrottle === null) {
      testInfo.annotations.push({
        type: "limitation",
        description:
          "WebKit runs without CPU throttling. Frame time p95 is report-only.",
      });
    }

    if (home3d) {
      await startScene(page);
      await page
        .locator(SCENE_CANVAS)
        .waitFor({ state: "attached", timeout: 15_000 });
    }
    await settleAtTop(page);
    const { timestamps, reachedBottom } = await measureScroll(page);
    const frameStats = calculateFrameStats(timestamps);
    const sceneState = home3d
      ? await page.evaluate(
          ({ canvasSelector, fallbackSelector }) => {
            const canvas = document.querySelector(canvasSelector);
            return {
              tier:
                canvas
                  ?.closest("[data-scene-tier]")
                  ?.getAttribute("data-scene-tier") ?? null,
              mode: canvas
                ? "3d"
                : document.querySelector(fallbackSelector)
                  ? "fallback"
                  : "unknown",
            };
          },
          { canvasSelector: SCENE_CANVAS, fallbackSelector: HERO_FALLBACK },
        )
      : undefined;
    const finalTier = Number(sceneState?.tier);
    const scene = sceneState && {
      requestedTier,
      ...sceneState,
      particleCount:
        sceneState.mode === "3d" &&
        (finalTier === 1 || finalTier === 2 || finalTier === 3)
          ? tierConfig[finalTier].particleCount
          : null,
    };
    const result = {
      url: page.url(),
      project,
      cpuThrottle,
      viewport: page.viewportSize(),
      durationMs: SCROLL_DURATION_MS,
      frameStats,
      reachedBottom,
      ...(scene && { scene }),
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
    // SwiftShader under CPU throttling cannot represent device GPU performance (ADR-0025).
    if (home3d) {
      // Frame stats are record-only, but the forced tier must take effect.
      expect.soft(sceneState?.mode).toBe("3d");
      expect.soft(sceneState?.tier).toBe(String(requestedTier));
      return;
    }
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
    name: "관심 직업 3개, 나란히 놓고 보자.",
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
