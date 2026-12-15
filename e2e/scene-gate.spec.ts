import { expect, test, type Page, type Request } from "@playwright/test";
import { LOW_END_PROJECT } from "../playwright.config.ts";
import { particleManifest } from "../src/three/particles-manifest.ts";

type WebGL = WebGLRenderingContext | WebGL2RenderingContext;

declare global {
  interface Window {
    sceneTestWebGL: { contexts: Set<WebGL>; peakLive: number; calls: number };
    sceneTestLcp: string | null;
  }
}

const heroText = "네가 꿈꾸는 직업, 10년 뒤에도 있을까?";
const heroFallback = (page: Page) =>
  page.locator("#hero img[src='/fallback/hero-720.webp']");
const chunkPath = /^\/_next\/static\/chunks\/.*\.js$/;

function recordChunkRequests(page: Page) {
  const requests: Request[] = [];
  page.on("request", (request) => {
    if (chunkPath.test(new URL(request.url()).pathname)) {
      requests.push(request);
    }
  });
  return requests;
}

async function findSceneChunks(requests: Request[]) {
  const chunks = await Promise.all(
    requests.map(async (request) => {
      const response = await request.response();
      if (!response) throw new Error(`No response for ${request.url()}`);
      const body = await response.body();
      return body.includes("WebGLRenderer") ? request : null;
    }),
  );
  return chunks.filter((chunk) => chunk !== null);
}

function recordGatedRequests(page: Page) {
  const requests: string[] = [];
  let loaded = false;
  page.on("load", () => {
    loaded = true;
  });
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (
      pathname.startsWith("/particles/") ||
      (loaded && chunkPath.test(pathname))
    ) {
      requests.push(pathname);
    }
  });
  return requests;
}

async function setHardware(
  page: Page,
  deviceMemory = 8,
  hardwareConcurrency = 8,
) {
  await page.addInitScript(
    ({ deviceMemory, hardwareConcurrency }) => {
      Object.defineProperties(navigator, {
        deviceMemory: { value: deviceMemory },
        hardwareConcurrency: { value: hardwareConcurrency },
      });
    },
    { deviceMemory, hardwareConcurrency },
  );
}

async function recordWebGL(
  page: Page,
  {
    available = true,
    failOnCall,
  }: { available?: boolean; failOnCall?: number } = {},
) {
  await page.addInitScript(
    ({ available, failOnCall }) => {
      const stats = { contexts: new Set<WebGL>(), peakLive: 0, calls: 0 };
      window.sceneTestWebGL = stats;
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        options?: unknown,
      ) {
        const isWebGL = ["webgl", "webgl2", "experimental-webgl"].includes(
          type,
        );
        if (isWebGL) {
          stats.calls++;
          if (!available || stats.calls === failOnCall) return null;
        }
        const context: RenderingContext | null = Reflect.apply(
          getContext,
          this,
          [type, options],
        );
        if (context && isWebGL) {
          stats.contexts.add(context as WebGL);
          const live = [...stats.contexts].filter((gl) => !gl.isContextLost());
          stats.peakLive = Math.max(stats.peakLive, live.length);
        }
        return context;
      } as typeof getContext;
    },
    { available, failOnCall },
  );
}

async function waitAfterLoad(page: Page, milliseconds: number) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const [navigation] = performance.getEntriesByType(
          "navigation",
        ) as PerformanceNavigationTiming[];
        return navigation?.loadEventEnd ?? 0;
      }),
    )
    .toBeGreaterThan(0);
  await page.evaluate(async (delay) => {
    const [navigation] = performance.getEntriesByType(
      "navigation",
    ) as PerformanceNavigationTiming[];
    await new Promise<void>((resolve) => {
      window.setTimeout(
        resolve,
        Math.max(0, navigation.loadEventEnd + delay - performance.now()),
      );
    });
  }, milliseconds);
}

test.describe("landing page scene gate", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      testInfo.project.name !== LOW_END_PROJECT,
      "Chromium WebGL coverage",
    );
  });

  for (const height of [560, 640]) {
    test(`keeps the hero cloud below the CTA at 360x${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height });
      await setHardware(page);
      await page.goto("/");

      const wrapper = page.locator("[data-hero-cloud-top]");
      await expect(wrapper.locator("canvas")).toHaveAttribute(
        "data-scene-tier",
        /^[1-3]$/,
        { timeout: 15_000 },
      );
      const ctaBottom = await page
        .getByRole("link", { name: "바로 비교하기", exact: true })
        .evaluate((link) => link.getBoundingClientRect().bottom);
      const cloudTop = Number(
        await wrapper.getAttribute("data-hero-cloud-top"),
      );
      expect(cloudTop).toBeGreaterThanOrEqual(ctaBottom);
    });
  }

  test("loads the 3D chunk after load and keeps one live WebGL context", async ({
    page,
  }) => {
    const chunkRequests = recordChunkRequests(page);
    const gatedRequests = recordGatedRequests(page);
    await setHardware(page);
    await recordWebGL(page);
    await page.goto("/");
    const canvas = page.locator("canvas");
    await expect(canvas).toHaveCount(1);
    await expect(canvas).toHaveAttribute("data-scene-tier", "3");
    const size = await canvas.evaluate((element: HTMLCanvasElement) => ({
      width: element.width,
      height: element.height,
    }));
    expect(size.width).toBeGreaterThan(0);
    expect(size.height).toBeGreaterThan(0);
    expect(
      gatedRequests.filter((path) => path.startsWith("/particles/")).sort(),
    ).toEqual(particleManifest.icons.map(({ path }) => path).sort());

    await canvas.evaluate((element: HTMLCanvasElement) => {
      const { requestAnimationFrame, cancelAnimationFrame } = window;
      // Run below the monitor's FPS threshold until the first tier change.
      window.requestAnimationFrame = (callback) =>
        window.setTimeout(() => {
          if (element.dataset.sceneTier !== "3") {
            window.requestAnimationFrame = requestAnimationFrame;
            window.cancelAnimationFrame = cancelAnimationFrame;
          }
          callback(performance.now());
        }, 35);
      window.cancelAnimationFrame = (handle) => window.clearTimeout(handle);
    });
    await expect(canvas).toHaveAttribute("data-scene-tier", "2", {
      timeout: 12_000,
    });
    await expect
      .poll(() =>
        canvas.evaluate((element: HTMLCanvasElement) => element.width),
      )
      .toBeLessThan(size.width);

    await expect
      .poll(() =>
        page.evaluate(() => {
          const { contexts, peakLive } = window.sceneTestWebGL;
          const attached = (context: WebGL) =>
            context.canvas instanceof HTMLCanvasElement &&
            context.canvas.isConnected;
          return {
            releasedProbes: [...contexts].filter(
              (context) => !attached(context) && context.isContextLost(),
            ).length,
            liveCanvasContexts: [...contexts].filter(
              (context) => attached(context) && !context.isContextLost(),
            ).length,
            peakLive,
          };
        }),
      )
      .toEqual({ releasedProbes: 1, liveCanvasContexts: 1, peakLive: 1 });

    const loadEventEnd = await page.evaluate(() => {
      const [navigation] = performance.getEntriesByType(
        "navigation",
      ) as PerformanceNavigationTiming[];
      return performance.timeOrigin + navigation.loadEventEnd;
    });
    const requests = await findSceneChunks(chunkRequests);
    expect(requests.length).toBeGreaterThan(0);
    for (const request of requests) {
      expect(request.timing().startTime, request.url()).toBeGreaterThanOrEqual(
        loadEventEnd,
      );
    }
  });

  test("keeps lazy chunks and particles off the network with reduced motion", async ({
    page,
  }) => {
    const gatedRequests = recordGatedRequests(page);
    await setHardware(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await waitAfterLoad(page, 3000);
    expect(gatedRequests).toEqual([]);
    await expect(heroFallback(page)).toBeVisible();
    await expect(page.locator("#hero-heading")).toHaveText(heroText);
  });

  test("keeps lazy chunks and particles off the network at tier 0", async ({
    page,
  }) => {
    const gatedRequests = recordGatedRequests(page);
    await setHardware(page, 1, 2);
    await page.goto("/");
    await waitAfterLoad(page, 3000);
    expect(gatedRequests).toEqual([]);
    await expect(heroFallback(page)).toBeVisible();
  });

  test("shows fallback and retains the headings when WebGL is unavailable", async ({
    page,
  }) => {
    await setHardware(page);
    await recordWebGL(page, { available: false });
    await page.goto("/");
    await expect(heroFallback(page)).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
    for (const heading of [
      heroText,
      "AI는 이미 일을 바꾸고 있다",
      "AI와 함께 커지는 일도 있다",
      "직업은 업무의 묶음이다",
    ]) {
      await expect(
        page.getByRole("heading", { name: heading, exact: true }),
      ).toBeVisible();
    }
  });

  test("shows fallback when the scene chunk request is aborted", async ({
    page,
  }) => {
    const chunkRequests = recordChunkRequests(page);
    await setHardware(page);
    await recordWebGL(page);
    await page.goto("/");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible();
    const sceneChunks = new Set(
      (await findSceneChunks(chunkRequests)).map((request) => request.url()),
    );
    expect(sceneChunks.size).toBeGreaterThan(0);

    let didAbort = false;
    await page.route(
      (url) => sceneChunks.has(url.href),
      (route) => {
        didAbort = true;
        return route.abort();
      },
    );
    await page.reload();
    await expect(heroFallback(page)).toBeVisible();
    await expect(canvas).toHaveCount(0);
    expect(didAbort).toBe(true);
    expect(await page.evaluate(() => window.sceneTestWebGL.contexts.size)).toBe(
      1,
    );
  });

  test("shows fallback when the renderer fails after a successful WebGL probe", async ({
    page,
  }) => {
    await setHardware(page);
    await recordWebGL(page, { failOnCall: 2 });
    await page.goto("/");
    await expect(heroFallback(page)).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
    const { calls, contexts } = await page.evaluate(() => ({
      calls: window.sceneTestWebGL.calls,
      contexts: window.sceneTestWebGL.contexts.size,
    }));
    expect(calls).toBeGreaterThanOrEqual(2);
    expect(contexts).toBeGreaterThan(0);
  });

  test("unmounts the canvas and shows fallback when its context is lost", async ({
    page,
  }) => {
    await setHardware(page);
    await recordWebGL(page);
    await page.goto("/");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible();
    await expect
      .poll(() =>
        canvas.evaluate((element) => {
          const context = [...window.sceneTestWebGL.contexts].find(
            (gl) => gl.canvas === element,
          );
          const extension = context?.getExtension("WEBGL_lose_context");
          if (!extension) return false;
          extension.loseContext();
          return true;
        }),
      )
      .toBe(true);
    await expect(heroFallback(page)).toBeVisible();
    await expect(canvas).toHaveCount(0);
  });

  test("hides the canvas below concept and reveals it again at the top", async ({
    page,
  }) => {
    await setHardware(page);
    await page.goto("/");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible();
    await page.locator("#concept").evaluate((concept) => {
      window.scrollBy({
        top: concept.getBoundingClientRect().bottom + 40,
        behavior: "instant",
      });
    });
    await expect(canvas).toHaveCSS("visibility", "hidden");
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveCount(1);
  });

  for (const reducedMotion of ["reduce", "no-preference"] as const) {
    test(`keeps the hero heading as LCP with reducedMotion=${reducedMotion}`, async ({
      page,
    }) => {
      await setHardware(page);
      await page.emulateMedia({ reducedMotion });
      await page.addInitScript(() => {
        window.sceneTestLcp = null;
        new PerformanceObserver((list) => {
          const entry = list.getEntries().at(-1) as LargestContentfulPaint;
          window.sceneTestLcp = entry.element?.closest("h1")?.id ?? null;
        }).observe({ type: "largest-contentful-paint", buffered: true });
      });
      await page.goto("/");
      await waitAfterLoad(page, 4000);
      expect(await page.evaluate(() => window.sceneTestLcp)).toBe(
        "hero-heading",
      );
    });
  }
});
