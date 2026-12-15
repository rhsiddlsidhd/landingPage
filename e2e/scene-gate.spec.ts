import { expect, test, type Page, type Request } from "@playwright/test";
import { particleManifest } from "../src/three/particles-manifest.ts";

type WebGL = WebGLRenderingContext | WebGL2RenderingContext;
type PointDraw = { count: number; time: number };

declare global {
  interface Window {
    sceneTestWebGL: {
      contexts: Set<WebGL>;
      peakLive: number;
      calls: number;
      draws: number;
      pointDraws: PointDraw[];
    };
    sceneTestSlowFrames: boolean;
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
      return {
        request,
        gsap: body.includes("ScrollTrigger") || body.includes("GSAP target "),
        three: body.includes("WebGLRenderer"),
      };
    }),
  );
  return chunks.filter(({ gsap, three }) => gsap || three);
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
      const stats = {
        contexts: new Set<WebGL>(),
        peakLive: 0,
        calls: 0,
        draws: 0,
        pointDraws: [] as PointDraw[],
      };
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
          const gl = context as WebGL;
          if (type === "webgl2" && !stats.contexts.has(gl)) {
            const drawArrays = gl.drawArrays.bind(gl);
            gl.drawArrays = (mode, first, count) => {
              stats.draws++;
              if (mode === gl.POINTS) {
                stats.pointDraws.push({ count, time: performance.now() });
              }
              drawArrays(mode, first, count);
            };
          }
          stats.contexts.add(gl);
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

async function scatterParticles(page: Page) {
  const beforeScroll = await page.evaluate(() => {
    const hero = document.getElementById("hero")!;
    const threat = document.getElementById("threat")!;
    const { pointDraws } = window.sceneTestWebGL;
    const top = hero.offsetHeight + threat.offsetHeight / 2 + 32;
    window.scrollTo({ top, behavior: "instant" });
    return pointDraws.length;
  });
  await expect
    .poll(() =>
      page.evaluate((previous) => {
        const { pointDraws } = window.sceneTestWebGL;
        return pointDraws.length > previous ? pointDraws.at(-1)?.count : 0;
      }, beforeScroll),
    )
    .toBe(Math.ceil(particleManifest.pointCount * 0.1));
}

test.describe("landing page scene gate", () => {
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

  test("loads separate GSAP and 3D chunks after load and keeps one live WebGL context", async ({
    page,
  }) => {
    const chunkRequests = recordChunkRequests(page);
    const gatedRequests = recordGatedRequests(page);
    await setHardware(page);
    await recordWebGL(page);
    await page.addInitScript(() => {
      const { requestAnimationFrame, cancelAnimationFrame } = window;
      // GSAP captures requestAnimationFrame during initialization.
      window.requestAnimationFrame = (callback) =>
        window.sceneTestSlowFrames
          ? -window.setTimeout(() => callback(performance.now()), 35)
          : requestAnimationFrame(callback);
      window.cancelAnimationFrame = (handle) => {
        if (handle < 0) window.clearTimeout(-handle);
        else cancelAnimationFrame(handle);
      };
    });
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

    await page.evaluate(() => {
      window.sceneTestSlowFrames = true;
    });
    await expect(canvas).toHaveAttribute("data-scene-tier", "2", {
      timeout: 25_000,
    });
    await page.evaluate(() => {
      window.sceneTestSlowFrames = false;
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
    const chunks = await findSceneChunks(chunkRequests);
    expect(chunks.some(({ gsap }) => gsap)).toBe(true);
    expect(chunks.some(({ three }) => three)).toBe(true);
    expect(
      chunks
        .filter(({ gsap, three }) => gsap && three)
        .map(({ request }) => request.url()),
    ).toEqual([]);
    for (const { request } of chunks) {
      expect(request.timing().startTime, request.url()).toBeGreaterThanOrEqual(
        loadEventEnd,
      );
    }
  });

  test("keeps lazy chunks and particles off the network with reduced motion", async ({
    page,
  }) => {
    const chunkRequests = recordChunkRequests(page);
    const gatedRequests = recordGatedRequests(page);
    await setHardware(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await waitAfterLoad(page, 3000);
    expect(gatedRequests).toEqual([]);
    expect(await findSceneChunks(chunkRequests)).toEqual([]);
    await expect(heroFallback(page)).toBeVisible();
    await expect(page.locator("#hero-heading")).toHaveText(heroText);
  });

  test("holds the hero icons between morphs at the top", async ({ page }) => {
    await setHardware(page);
    await recordWebGL(page);
    await page.goto("/");
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    // Start once the canvas has drawn enough frames to reach the first morph.
    const start = 5;
    await expect
      .poll(() => page.evaluate(() => window.sceneTestWebGL.pointDraws.length))
      .toBeGreaterThan(start);

    const times = await page.evaluate(async (start) => {
      const { pointDraws } = window.sceneTestWebGL;
      const end = pointDraws[start].time + 4000;
      await new Promise<void>((resolve) =>
        window.setTimeout(resolve, Math.max(0, end - performance.now())),
      );
      return pointDraws
        .slice(start)
        .filter(({ time }) => time <= end)
        .map(({ time }) => time);
    }, start);
    expect(times.length).toBeGreaterThan(1);
    expect(
      times.slice(1).some((time, index) => time - times[index] >= 1000),
    ).toBe(true);
  });

  test("rests the visible canvas when the particles are fully scattered", async ({
    page,
  }) => {
    await setHardware(page);
    await recordWebGL(page);
    await page.goto("/");
    const canvas = page.locator("canvas[data-scene-tier]");
    await expect(canvas).toBeVisible();
    await waitAfterLoad(page, 3000);

    await scatterParticles(page);

    await page.waitForTimeout(300);
    const drawsWhileStill = await page.evaluate(async () => {
      const before = window.sceneTestWebGL.draws;
      await new Promise((resolve) => window.setTimeout(resolve, 1500));
      return window.sceneTestWebGL.draws - before;
    });
    expect(drawsWhileStill).toBe(0);
    await expect(canvas).toBeVisible();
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
      (await findSceneChunks(chunkRequests))
        .filter(({ three }) => three)
        .map(({ request }) => request.url()),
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
    await recordWebGL(page);
    await page.goto("/");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveAttribute("data-scene-tier", "3");
    await scatterParticles(page);
    await page.locator("#concept").evaluate((concept) => {
      window.scrollBy({
        top: concept.getBoundingClientRect().bottom + 40,
        behavior: "instant",
      });
    });
    await expect(canvas).toHaveCSS("visibility", "hidden");
    await page.evaluate(() => {
      // Keep the first draw after the jump even if ScrollTrigger later updates.
      window.sceneTestWebGL.pointDraws.length = 0;
      window.scrollTo({ top: 0, behavior: "instant" });
    });
    await expect(canvas).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => window.sceneTestWebGL.pointDraws[0]?.count),
      )
      .toBe(particleManifest.pointCount);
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
