import { expect, test, type Page, type Request } from "@playwright/test";
import { particleManifest } from "../src/three/particles-manifest.ts";
import { SCENE_START_DELAY_MS } from "../src/three/scene-gate-lazy.tsx";
import {
  getBlockPlacement,
  getSplitRange,
} from "../src/three/task-block-layout.ts";

type WebGL = WebGLRenderingContext | WebGL2RenderingContext;
type Rect = Pick<DOMRectReadOnly, "top" | "bottom" | "left" | "right">;
type DrawLog = "blockDraws" | "pointDraws";
type ScrollTarget =
  number | { selector: string; edge: "top" | "bottom"; offset: number };
type BlockDraw = {
  instances: number;
  split: number;
  bounds?: {
    columns: number;
    left: number;
    right: number;
    top: number;
    bottom: number;
  };
};
type PointDraw = {
  count: number;
  time: number;
  blend: number[];
  pixels?: Uint8Array;
  particles?: {
    morph: number;
    scatter: number;
    gather: number;
    lightBoundary: number;
    center: Float32Array;
    scale: Float32Array;
    pointSize: number;
    position: WebGLBuffer | null;
    target: WebGLBuffer | null;
  };
};

declare global {
  interface Window {
    sceneTestWebGL: {
      contexts: Set<WebGL>;
      liveContexts: () => WebGL[];
      peakLive: number;
      rendererContextFailed: boolean;
      draws: number;
      lastDrawAt: number;
      blockDraws: BlockDraw[];
      pointDraws: PointDraw[];
    };
    sceneTestReadPixels?: boolean;
    sceneTestSlowFrames: boolean;
    sceneTestLcp: string | null;
  }
}

const heroText = "네가 꿈꾸는 직업, 10년 뒤에도 있을까?";
const heroFallback = (page: Page) =>
  page.locator("#hero img[src='/fallback/hero-720.webp']");
const shiftFallback = (page: Page) =>
  page.locator("#shift [data-scene-stage] img");
const chunkPath = /^\/_next\/static\/chunks\/.*\.js$/;
// Expected tier-3 draw counts for the icon and the scattered field.
const TIER_3_PARTICLE_COUNT = 3_400;
const TIER_3_FIELD_COUNT = 340;
// The concept scene draws one instance for each of the six tasks.
const TASK_BLOCK_COUNT = 6;
const SCENE_VIEWPORTS = [
  [360, 560],
  [360, 640],
  [768, 1024],
  [1280, 800],
  [1920, 1080],
] as const;
const REST_WINDOW_MS = 1_500;
const DRAW_SETTLE_MS = 300;
// The scene must stop drawing this soon after the motion that triggered it.
const REST_SETTLE_TIMEOUT_MS = 3_000;
// hero-particle-motion.ts holds each icon for 1.8s and morphs for 0.9s.
const HERO_HOLD_MS = 1_800;
const HERO_MORPH_MS = 900;
const HERO_HOLD_TOLERANCE_MS = 250;

async function startScene(page: Page) {
  // Allow hydration to install the listeners before sending a single event.
  await page.waitForLoadState("networkidle");
  return page.evaluate(() => {
    const start = performance.timeOrigin + performance.now();
    window.dispatchEvent(new Event("pointerdown"));
    return start;
  });
}

async function tryStartingBlockedScene(page: Page) {
  await startScene(page);
  // Cover both start paths: the interaction above and the delayed start
  // (SCENE_START_DELAY_MS after load, then an idle callback capped at 2s).
  await waitAfterLoad(page, SCENE_START_DELAY_MS + 2_000);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        // Let the preparation callback and its requests run if the gate leaked.
        window.requestIdleCallback(() => window.setTimeout(resolve, 100), {
          timeout: 2_000,
        });
      }),
  );
}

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

function getLoadEventEnd(page: Page) {
  return page.evaluate(() => {
    const [navigation] = performance.getEntriesByType(
      "navigation",
    ) as PerformanceNavigationTiming[];
    return performance.timeOrigin + navigation.loadEventEnd;
  });
}

function recordParticleRequests(page: Page) {
  const requests: string[] = [];
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/particles/")) requests.push(pathname);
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
    failRenderer = false,
    trackParticles = false,
  }: {
    available?: boolean;
    failRenderer?: boolean;
    trackParticles?: boolean;
  } = {},
) {
  await page.addInitScript(
    ({ available, failRenderer, trackParticles }) => {
      const contexts = new Set<WebGL>();
      const stats = {
        contexts,
        liveContexts: () => [...contexts].filter((gl) => !gl.isContextLost()),
        peakLive: 0,
        rendererContextFailed: false,
        draws: 0,
        lastDrawAt: 0,
        blockDraws: [] as BlockDraw[],
        pointDraws: [] as PointDraw[],
      };
      window.sceneTestWebGL = stats;
      const recordDraw = () => {
        stats.draws++;
        stats.lastDrawAt = performance.now();
      };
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
          if (!available) return null;
          if (
            failRenderer &&
            this.isConnected &&
            this.closest("[data-hero-canvas]")
          ) {
            stats.rendererContextFailed = true;
            return null;
          }
        }
        const context: RenderingContext | null = Reflect.apply(
          getContext,
          this,
          [type, options],
        );
        if (context && isWebGL) {
          const gl = context as WebGL;
          if (type === "webgl2" && !stats.contexts.has(gl)) {
            let blend: number[] = [];
            const blendFunc = gl.blendFunc.bind(gl);
            const blendFuncSeparate = gl.blendFuncSeparate.bind(gl);
            gl.blendFunc = (src, dst) => {
              blend = [src, dst];
              blendFunc(src, dst);
            };
            gl.blendFuncSeparate = (src, dst, srcAlpha, dstAlpha) => {
              blend = [src, dst, srcAlpha, dstAlpha];
              blendFuncSeparate(src, dst, srcAlpha, dstAlpha);
            };
            const recordBlocks = (instances: number) => {
              recordDraw();
              const program = gl.getParameter(
                gl.CURRENT_PROGRAM,
              ) as WebGLProgram;
              const split = gl.getUniformLocation(program, "uSplit")!;
              const draw: BlockDraw = {
                instances,
                split: gl.getUniform(program, split) as number,
              };
              if (window.sceneTestReadPixels) {
                // Read the opaque pass before transparent particles are drawn.
                const canvas = gl.canvas as HTMLCanvasElement;
                const rect = canvas.getBoundingClientRect();
                const { width, height } = canvas;
                const pixels = new Uint8Array(width * height * 4);
                gl.readPixels(
                  0,
                  0,
                  width,
                  height,
                  gl.RGBA,
                  gl.UNSIGNED_BYTE,
                  pixels,
                );
                let left = width;
                let bottom = height;
                let right = 0;
                let top = 0;
                const occupied = new Uint8Array(width);
                for (let i = 0; i < width * height; i++) {
                  if (!pixels[i * 4 + 3]) continue;
                  const x = i % width;
                  const y = Math.floor(i / width);
                  occupied[x] = 1;
                  left = Math.min(left, x);
                  right = Math.max(right, x + 1);
                  bottom = Math.min(bottom, y);
                  top = Math.max(top, y + 1);
                }
                draw.bounds = {
                  columns: occupied.filter(
                    (value, i) => value && !occupied[i - 1],
                  ).length,
                  left: rect.left + (left * rect.width) / width,
                  right: rect.left + (right * rect.width) / width,
                  top: rect.bottom - (top * rect.height) / height,
                  bottom: rect.bottom - (bottom * rect.height) / height,
                };
              }
              stats.blockDraws.push(draw);
            };
            const gl2 = gl as WebGL2RenderingContext;
            const elements = gl2.drawElementsInstanced.bind(gl2);
            gl2.drawElementsInstanced = (
              mode,
              count,
              type,
              offset,
              instances,
            ) => {
              elements(mode, count, type, offset, instances);
              recordBlocks(instances);
            };
            const arrays = gl2.drawArraysInstanced.bind(gl2);
            gl2.drawArraysInstanced = (mode, first, count, instances) => {
              arrays(mode, first, count, instances);
              recordBlocks(instances);
            };
            const drawArrays = gl.drawArrays.bind(gl);
            gl.drawArrays = (mode, first, count) => {
              recordDraw();
              drawArrays(mode, first, count);
              if (mode === gl.POINTS) {
                const draw: PointDraw = {
                  count,
                  time: performance.now(),
                  blend,
                };
                if (trackParticles) {
                  const program = gl.getParameter(
                    gl.CURRENT_PROGRAM,
                  ) as WebGLProgram;
                  const uniform = (name: string): unknown =>
                    gl.getUniform(
                      program,
                      gl.getUniformLocation(program, name)!,
                    );
                  const buffer = (name: string) =>
                    gl.getVertexAttrib(
                      gl.getAttribLocation(program, name),
                      gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING,
                    ) as WebGLBuffer | null;
                  draw.particles = {
                    morph: uniform("uMorph") as number,
                    scatter: uniform("uScatter") as number,
                    gather: uniform("uGather") as number,
                    lightBoundary: uniform("uLightBoundary") as number,
                    center: uniform("uPuzzleCenter") as Float32Array,
                    scale: uniform("uPuzzleScale") as Float32Array,
                    pointSize: uniform("uPointSize") as number,
                    position: buffer("position"),
                    target: buffer("aTarget"),
                  };
                }
                if (window.sceneTestReadPixels && count > 0) {
                  const { drawingBufferWidth, drawingBufferHeight } = gl;
                  draw.pixels = new Uint8Array(
                    drawingBufferWidth * drawingBufferHeight * 4,
                  );
                  gl.readPixels(
                    0,
                    0,
                    drawingBufferWidth,
                    drawingBufferHeight,
                    gl.RGBA,
                    gl.UNSIGNED_BYTE,
                    draw.pixels,
                  );
                }
                stats.pointDraws.push(draw);
              }
            };
          }
          stats.contexts.add(gl);
          stats.peakLive = Math.max(
            stats.peakLive,
            stats.liveContexts().length,
          );
        }
        return context;
      } as typeof getContext;
    },
    { available, failRenderer, trackParticles },
  );
}

function webGLContexts(page: Page) {
  return page.evaluate(() => {
    const { contexts, liveContexts, peakLive, rendererContextFailed } =
      window.sceneTestWebGL;
    const attached = (context: WebGL) =>
      context.canvas instanceof HTMLCanvasElement && context.canvas.isConnected;
    const live = liveContexts();
    const liveCanvasContexts = live.filter(attached).length;
    return {
      hasDetachedProbe: [...contexts].some((context) => !attached(context)),
      liveDetachedContexts: live.length - liveCanvasContexts,
      liveCanvasContexts,
      peakLive,
      rendererContextFailed,
    };
  });
}

async function expectCanvasAtRest(page: Page) {
  const drawCount = await page
    .waitForFunction(
      (settleMs) => {
        const { draws, lastDrawAt } = window.sceneTestWebGL;
        return performance.now() - lastDrawAt >= settleMs && draws;
      },
      DRAW_SETTLE_MS,
      { timeout: REST_SETTLE_TIMEOUT_MS },
    )
    .catch(() => {
      throw new Error(`canvas did not rest within ${REST_SETTLE_TIMEOUT_MS}ms`);
    });
  const before = await drawCount.jsonValue();
  const after = await page.evaluate(async (restMs) => {
    await new Promise<void>((resolve) => window.setTimeout(resolve, restMs));
    return window.sceneTestWebGL.draws;
  }, REST_WINDOW_MS);
  expect(after).toBe(before);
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

async function scrollAndAwaitDraw(
  page: Page,
  log: DrawLog,
  target: ScrollTarget,
  expectDraw?: (before: number) => Promise<void>,
) {
  const before = await page.evaluate(
    ({ log, target }) => {
      const before = window.sceneTestWebGL[log].length;
      if (typeof target === "number") {
        window.scrollTo({ top: target, behavior: "instant" });
      } else {
        const { selector, edge, offset } = target;
        const rect = document.querySelector(selector)!.getBoundingClientRect();
        window.scrollBy({ top: rect[edge] + offset, behavior: "instant" });
      }
      return before;
    },
    { log, target },
  );
  if (expectDraw) {
    await expectDraw(before);
  } else {
    await expect
      .poll(() =>
        page.evaluate((log) => window.sceneTestWebGL[log].length, log),
      )
      .toBeGreaterThan(before);
  }
  return before;
}

async function scatterParticles(page: Page) {
  const top = await page.evaluate(() => {
    const hero = document.getElementById("hero")!;
    const threat = document.getElementById("threat")!;
    return hero.offsetHeight + threat.offsetHeight / 2 + 32;
  });
  await scrollAndAwaitDraw(page, "pointDraws", top, (before) =>
    expect
      .poll(() =>
        page.evaluate((previous) => {
          const { pointDraws } = window.sceneTestWebGL;
          return pointDraws.length > previous ? pointDraws.at(-1)?.count : 0;
        }, before),
      )
      .toBe(TIER_3_FIELD_COUNT),
  );
}

async function gatherParticles(page: Page, offset = 0) {
  await scrollAndAwaitDraw(
    page,
    "pointDraws",
    { selector: "#shift", edge: "top", offset },
    (before) =>
      expect
        .poll(() =>
          page.evaluate((previous) => {
            const { pointDraws } = window.sceneTestWebGL;
            if (pointDraws.length <= previous) return null;
            const draw = pointDraws.at(-1)!;
            return { count: draw.count, gather: draw.particles?.gather };
          }, before),
        )
        .toEqual({ count: TIER_3_PARTICLE_COUNT, gather: 1 }),
  );
}

// Long copy can push the intact block below the nominal split start.
async function conceptSplitPositions(page: Page) {
  const { bounds, stage, width, viewport, maxScroll } = await page
    .locator("#concept")
    .evaluate((concept) => {
      const section = concept.getBoundingClientRect();
      const text = concept
        .querySelector("[data-concept-content]")!
        .getBoundingClientRect();
      const stage = concept
        .querySelector("[data-scene-stage]")!
        .getBoundingClientRect();
      return {
        bounds: {
          top: section.top + window.scrollY,
          bottom: section.bottom + window.scrollY,
          textRight: text.right,
          textBottom: text.bottom + window.scrollY,
        },
        stage: {
          left: stage.left,
          right: stage.right,
          top: stage.top + window.scrollY,
          bottom: stage.bottom + window.scrollY,
        },
        width: section.width,
        viewport: window.innerHeight,
        maxScroll: document.documentElement.scrollHeight - window.innerHeight,
      };
    });
  const { solidBottom } = getBlockPlacement(bounds, width, viewport, stage);
  const { start, end } = getSplitRange(
    bounds.top,
    viewport,
    maxScroll,
    solidBottom,
  );
  return {
    before: Math.floor(start) - 1,
    visible: Math.ceil(start) + 2,
    middle: (start + end) / 2,
    after: Math.ceil(end) + 1,
  };
}

async function scrollConcept(page: Page, top: number) {
  await scrollAndAwaitDraw(page, "blockDraws", top);
  return page.evaluate(() => window.sceneTestWebGL.blockDraws.at(-1)!);
}

function expectInside(bounds: Rect, stage: Rect, tolerance = 0) {
  const message = `Expected ${JSON.stringify(bounds)} inside ${JSON.stringify(stage)} (tolerance ${tolerance}px)`;
  expect(bounds.left, message).toBeGreaterThanOrEqual(stage.left - tolerance);
  expect(bounds.right, message).toBeLessThanOrEqual(stage.right + tolerance);
  expect(bounds.top, message).toBeGreaterThanOrEqual(stage.top - tolerance);
  expect(bounds.bottom, message).toBeLessThanOrEqual(stage.bottom + tolerance);
}

function expectClearOf(bounds: Rect, text: Rect) {
  expect(
    bounds.left >= text.right ||
      bounds.right <= text.left ||
      bounds.top >= text.bottom ||
      bounds.bottom <= text.top,
    `Expected ${JSON.stringify(bounds)} clear of ${JSON.stringify(text)}`,
  ).toBe(true);
}

test.describe("landing page scene gate", () => {
  for (const height of [560, 640]) {
    test(`keeps the hero cloud below the CTA at 360x${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height });
      await setHardware(page);
      await page.goto("/");
      await startScene(page);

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

  test("loads separate GSAP and 3D chunks on the first interaction after load and keeps one live WebGL context", async ({
    page,
  }) => {
    const chunkRequests = recordChunkRequests(page);
    const particleRequests = recordParticleRequests(page);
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
    await waitAfterLoad(page, 1_500);
    expect(await findSceneChunks(chunkRequests)).toEqual([]);
    expect(particleRequests).toEqual([]);
    const interactionTime = await startScene(page);
    const canvas = page.locator("canvas");
    await expect(canvas).toHaveCount(1);
    await expect(canvas).toHaveAttribute("data-scene-tier", "3");
    const size = await canvas.evaluate((element: HTMLCanvasElement) => ({
      width: element.width,
      height: element.height,
    }));
    expect(size.width).toBeGreaterThan(0);
    expect(size.height).toBeGreaterThan(0);
    expect(particleRequests.sort()).toEqual(
      particleManifest.icons.map(({ path }) => path).sort(),
    );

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
      .poll(() => webGLContexts(page))
      .toMatchObject({
        hasDetachedProbe: true,
        liveDetachedContexts: 0,
        liveCanvasContexts: 1,
        peakLive: 1,
      });

    const loadEventEnd = await getLoadEventEnd(page);
    const chunks = await findSceneChunks(chunkRequests);
    expect(interactionTime).toBeGreaterThanOrEqual(loadEventEnd);
    expect(chunks.some(({ gsap }) => gsap)).toBe(true);
    expect(chunks.some(({ three }) => three)).toBe(true);
    expect(
      chunks
        .filter(({ gsap, three }) => gsap && three)
        .map(({ request }) => request.url()),
    ).toEqual([]);
    for (const { request } of chunks) {
      expect(request.timing().startTime, request.url()).toBeGreaterThanOrEqual(
        interactionTime,
      );
      expect(request.timing().startTime, request.url()).toBeLessThan(
        loadEventEnd + SCENE_START_DELAY_MS,
      );
    }
  });

  test("loads the 3D chunk promptly after remembering an interaction before load", async ({
    page,
  }) => {
    const chunkRequests = recordChunkRequests(page);
    await setHardware(page);
    // Leave time for hydration while the test script holds the load event.
    await page.route("**/scene-test-load-blocker.js", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2_000));
      await route.fulfill({ contentType: "text/javascript", body: "" });
    });
    await page.addInitScript(() => {
      document.addEventListener(
        "DOMContentLoaded",
        () => {
          const script = document.createElement("script");
          script.src = "/scene-test-load-blocker.js";
          document.head.append(script);
        },
        { once: true },
      );
    });

    await page.goto("/", { waitUntil: "commit" });
    const dispatchedBeforeLoad = await page.evaluate(() => {
      if (document.readyState === "complete") return false;

      return new Promise<boolean>((resolve) => {
        const dispatch = () => window.dispatchEvent(new Event("pointerdown"));
        const interval = window.setInterval(dispatch, 100);
        window.addEventListener(
          "load",
          () => {
            window.clearInterval(interval);
            resolve(true);
          },
          { once: true },
        );
        dispatch();
      });
    });
    expect(dispatchedBeforeLoad).toBe(true);

    await expect(page.locator("#scene-sections canvas")).toBeAttached({
      timeout: 15_000,
    });
    const loadEventEnd = await getLoadEventEnd(page);
    const chunks = (await findSceneChunks(chunkRequests)).filter(
      ({ three }) => three,
    );
    expect(chunks.length).toBeGreaterThan(0);
    for (const { request } of chunks) {
      expect(request.timing().startTime, request.url()).toBeGreaterThanOrEqual(
        loadEventEnd - 50,
      );
      expect(request.timing().startTime, request.url()).toBeLessThan(
        loadEventEnd + 3_000,
      );
    }
  });

  test("replaces the pending hero image with the canvas after the delay without interaction", async ({
    page,
  }) => {
    const chunkRequests = recordChunkRequests(page);
    await setHardware(page);
    await page.goto("/");
    const canvas = page.locator("#scene-sections canvas");
    await expect(heroFallback(page)).toBeVisible();
    await expect(
      page.locator(
        "#shift [data-scene-stage] img, #concept [data-scene-stage] img",
      ),
    ).toHaveCount(0);
    await expect(canvas).toHaveCount(0);
    await expect(canvas).toBeAttached({
      timeout: SCENE_START_DELAY_MS + 8_000,
    });
    await expect(heroFallback(page)).toHaveCount(0);
    const loadEventEnd = await getLoadEventEnd(page);
    const chunks = await findSceneChunks(chunkRequests);
    expect(chunks.some(({ three }) => three)).toBe(true);
    for (const { request } of chunks) {
      expect(request.timing().startTime, request.url()).toBeGreaterThanOrEqual(
        loadEventEnd + SCENE_START_DELAY_MS - 50,
      );
    }
  });

  test("keeps lazy chunks and particles off the network with reduced motion", async ({
    page,
  }) => {
    const chunkRequests = recordChunkRequests(page);
    const particleRequests = recordParticleRequests(page);
    await setHardware(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(shiftFallback(page)).toBeVisible();
    await tryStartingBlockedScene(page);
    expect(await findSceneChunks(chunkRequests)).toEqual([]);
    expect(particleRequests).toEqual([]);
    await expect(heroFallback(page)).toBeVisible();
    await expect(shiftFallback(page)).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator("#hero-heading")).toHaveText(heroText);
  });

  test("holds the hero icons between morphs at the top", async ({ page }) => {
    await setHardware(page);
    await recordWebGL(page, { trackParticles: true });
    await page.goto("/");
    await startScene(page);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    const cycle = await page.waitForFunction(
      () => {
        const { pointDraws } = window.sceneTestWebGL;
        const inProgress = ({ particles }: PointDraw) =>
          particles && particles.morph > 0 && particles.morph < 1;
        const firstMorph = pointDraws.findIndex(inProgress);
        if (firstMorph === -1) return false;

        const completed = pointDraws.findIndex(
          ({ particles }, index) =>
            index > firstMorph && particles?.morph === 1,
        );
        if (completed === -1) return false;
        const held = pointDraws[completed];
        const following = pointDraws.slice(completed + 1);
        const changed = following.find(
          ({ particles }) =>
            particles &&
            (particles.morph !== 1 ||
              particles.position !== held.particles!.position ||
              particles.target !== held.particles!.target),
        );
        if (!changed?.particles) return false;
        const resumed = following.find(
          (draw) =>
            draw.particles?.target === changed.particles!.target &&
            inProgress(draw),
        );
        if (!resumed) return false;

        return {
          holdMs: changed.time - held.time,
          targetChanged: changed.particles.target !== held.particles!.target,
          progressAfterMs: resumed.time - changed.time,
        };
      },
      undefined,
      { timeout: 15_000 },
    );
    const observed = await cycle.jsonValue();
    if (!observed) throw new Error("Missing completed hero morph and hold");
    const { holdMs, targetChanged, progressAfterMs } = observed;
    expect(holdMs).toBeGreaterThanOrEqual(
      HERO_HOLD_MS - HERO_HOLD_TOLERANCE_MS,
    );
    expect(holdMs).toBeLessThanOrEqual(HERO_HOLD_MS + HERO_MORPH_MS);
    expect(targetChanged).toBe(true);
    expect(progressAfterMs).toBeLessThanOrEqual(HERO_MORPH_MS);
  });

  test("rests the visible canvas when the particles are fully scattered", async ({
    page,
  }) => {
    await setHardware(page);
    await recordWebGL(page);
    await page.goto("/");
    await startScene(page);
    const canvas = page.locator("canvas[data-scene-tier]");
    await expect(canvas).toBeVisible();

    await scatterParticles(page);
    await expectCanvasAtRest(page);
    await expect(canvas).toBeVisible();

    await scrollAndAwaitDraw(page, "pointDraws", 0, (beforeReturn) =>
      expect
        .poll(() =>
          page.evaluate(
            (index) => window.sceneTestWebGL.pointDraws[index]?.count,
            beforeReturn,
          ),
        )
        .toBe(TIER_3_PARTICLE_COUNT),
    );
  });

  test("regroups on shift, follows scroll, rests, and restores the first hero draw", async ({
    page,
  }) => {
    // Leave room between field points so overlapping sprites don't raise peak alpha.
    await page.setViewportSize({ width: 1280, height: 900 });
    await setHardware(page);
    await recordWebGL(page, { trackParticles: true });
    await page.goto("/");
    await startScene(page);
    const canvas = page.locator("canvas");
    await expect(canvas).toHaveAttribute("data-scene-tier", "3");
    await scatterParticles(page);
    const fieldDraw = await page.evaluate(
      () => window.sceneTestWebGL.pointDraws.length - 1,
    );

    await page.locator("#shift").evaluate((shift) => {
      window.sceneTestReadPixels = true;
      window.scrollBy({
        top: shift.getBoundingClientRect().top - window.innerHeight * 0.5,
        behavior: "instant",
      });
    });
    await expect
      .poll(() =>
        page.evaluate(() => !!window.sceneTestWebGL.pointDraws.at(-1)?.pixels),
      )
      .toBe(true);
    const edge = await canvas.evaluate((element: HTMLCanvasElement) => {
      window.sceneTestReadPixels = false;
      const { pixels, particles } = window.sceneTestWebGL.pointDraws.at(-1)!;
      if (!pixels || !particles) throw new Error("Missing particle readback");
      const shiftTop = document
        .getElementById("shift")!
        .getBoundingClientRect().top;
      const canvasRect = element.getBoundingClientRect();
      const expectedBoundary =
        element.height - shiftTop * (element.height / canvasRect.height);
      const light = { count: 0, red: 0, green: 0, blue: 0, maxAlpha: 0 };
      const dark = { count: 0, red: 0, green: 0, blue: 0, maxAlpha: 0 };
      // Readback starts at the bottom. Summing channels before dividing reduces
      // quantization error in the premultiplied colors of these faint points.
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] < 12) continue;
        const y = Math.floor(i / (element.width * 4)) + 0.5;
        const side = y < expectedBoundary ? light : dark;
        side.count++;
        side.maxAlpha = Math.max(side.maxAlpha, pixels[i + 3] / 255);
        side.red += pixels[i];
        side.green += pixels[i + 1];
        side.blue += pixels[i + 2];
      }
      return {
        scatter: particles.scatter,
        gather: particles.gather,
        boundaryError: Math.abs(particles.lightBoundary - expectedBoundary),
        shiftTopError: Math.abs(shiftTop - window.innerHeight * 0.5),
        light,
        dark,
      };
    });
    expect(edge).toMatchObject({ scatter: 1, gather: 0 });
    expect(edge.shiftTopError).toBeLessThanOrEqual(2);
    expect(edge.boundaryError).toBeLessThanOrEqual(2);
    for (const [side, ratio, alpha] of [
      [edge.light, 0x52 / 0x7a, 0.25],
      [edge.dark, 0xc6 / 0xff, 0.5],
    ] as const) {
      expect(side.count).toBeGreaterThan(0);
      expect(Math.abs(side.maxAlpha - alpha)).toBeLessThan(0.06);
      expect(Math.abs(side.red / side.green - ratio)).toBeLessThan(0.04);
      expect(side.blue / side.green).toBeLessThan(0.04);
    }

    await gatherParticles(page);
    const shift = await page.evaluate(() => {
      const { liveContexts, peakLive, pointDraws } = window.sceneTestWebGL;
      const live = liveContexts();
      const [context] = live;
      const [top] = pointDraws;
      const puzzle = pointDraws.at(-1)!;
      return {
        live: live.length,
        peakLive,
        additive: top.blend[1] === context.ONE,
        normal: puzzle.blend[1] === context.ONE_MINUS_SRC_ALPHA,
        y: puzzle.particles!.center[1],
        scrollY: window.scrollY,
      };
    });
    expect(shift).toMatchObject({
      live: 1,
      peakLive: 1,
      additive: true,
      normal: true,
    });
    await expect(canvas).toHaveCount(1);

    await gatherParticles(page, 40);
    const moved = await canvas.evaluate((element) => ({
      y: window.sceneTestWebGL.pointDraws.at(-1)!.particles!.center[1],
      scrollY: window.scrollY,
      canvasCssHeight: element.getBoundingClientRect().height,
    }));
    const deltaScroll = moved.scrollY - shift.scrollY;
    expect(deltaScroll).toBeGreaterThan(0);
    expect(
      Math.abs(moved.y - shift.y - (2 * deltaScroll) / moved.canvasCssHeight),
    ).toBeLessThan(0.002);
    await expectCanvasAtRest(page);

    const beforeExit = await scrollAndAwaitDraw(
      page,
      "pointDraws",
      { selector: "#shift", edge: "bottom", offset: 10 },
      (before) =>
        expect
          .poll(() =>
            page.evaluate((previous) => {
              const { pointDraws } = window.sceneTestWebGL;
              return pointDraws.length > previous
                ? pointDraws.at(-1)!.count
                : null;
            }, before),
          )
          .toBe(0),
    );

    await scrollAndAwaitDraw(page, "pointDraws", 0, (beforeReturn) =>
      expect
        .poll(() =>
          page.evaluate(
            ({ fieldDraw, beforeExit, beforeReturn }) => {
              const { pointDraws } = window.sceneTestWebGL;
              const field = pointDraws[fieldDraw].particles!;
              const puzzle = pointDraws[beforeExit - 1].particles!;
              const returned = pointDraws[beforeReturn];
              if (!returned?.particles) return null;
              return {
                count: returned.count,
                gather: returned.particles.gather,
                restored:
                  returned.particles.position === field.position &&
                  returned.particles.target === field.target &&
                  returned.particles.target !== puzzle.target,
                additive: returned.blend[1] === pointDraws[0].blend[1],
              };
            },
            { fieldDraw, beforeExit, beforeReturn },
          ),
        )
        .toEqual({
          count: TIER_3_PARTICLE_COUNT,
          gather: 0,
          restored: true,
          additive: true,
        }),
    );
  });

  for (const [width, height] of SCENE_VIEWPORTS) {
    test(`keeps the puzzle clear of shift text at ${width}x${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await setHardware(page);
      await recordWebGL(page, { trackParticles: true });
      await page.goto("/");
      await startScene(page);
      await expect(page.locator("canvas")).toHaveAttribute(
        "data-scene-tier",
        "3",
      );
      await gatherParticles(page);

      const { text, stage, statsTop, puzzle } = await page.evaluate(() => {
        const canvas = document.querySelector("canvas")!;
        const shift = document.getElementById("shift")!;
        const viewport = canvas.getBoundingClientRect();
        const { center, scale, pointSize } =
          window.sceneTestWebGL.pointDraws.at(-1)!.particles!;
        // The sampled icon coordinates are confined to [-1, 1]. Include the point sprite.
        const x = viewport.left + ((1 + center[0]) * viewport.width) / 2;
        const y = viewport.top + ((1 - center[1]) * viewport.height) / 2;
        const rx = ((scale[0] + pointSize / canvas.width) * viewport.width) / 2;
        const ry =
          ((scale[1] + pointSize / canvas.height) * viewport.height) / 2;
        return {
          text: shift
            .querySelector("[data-shift-content]")!
            .getBoundingClientRect()
            .toJSON() as DOMRect,
          stage: shift
            .querySelector("[data-scene-stage]")!
            .getBoundingClientRect()
            .toJSON() as DOMRect,
          statsTop: shift.querySelector("ul")!.getBoundingClientRect().top,
          puzzle: {
            left: x - rx,
            right: x + rx,
            top: y - ry,
            bottom: y + ry,
          },
        };
      });
      expectInside(puzzle, stage, 1);
      expect(statsTop).toBeGreaterThanOrEqual(puzzle.bottom);
      expectClearOf(puzzle, text);
    });
  }

  test("scrubs the split both ways and rests on one context after the split", async ({
    page,
  }) => {
    await setHardware(page);
    await recordWebGL(page, { trackParticles: true });
    await page.goto("/");
    await startScene(page);
    const canvas = page.locator("canvas[data-scene-tier]");
    await expect(canvas).toBeVisible();
    await scatterParticles(page);
    const blockCount = () =>
      page.evaluate(() => window.sceneTestWebGL.blockDraws.length);
    expect(await blockCount()).toBe(0);

    const { before, middle, after } = await conceptSplitPositions(page);
    expect((await scrollConcept(page, before)).split).toBe(0);
    expect((await scrollConcept(page, middle)).split).toBeCloseTo(0.5, 2);
    expect((await scrollConcept(page, after)).split).toBe(1);
    await expectCanvasAtRest(page);
    const still = await page.evaluate(() => {
      const stats = window.sceneTestWebGL;
      return {
        live: stats.liveContexts().length,
        peak: stats.peakLive,
        instances: stats.blockDraws.at(-1)!.instances,
        points: stats.pointDraws.at(-1)!.count,
      };
    });
    expect(still).toEqual({
      live: 1,
      peak: 1,
      instances: TASK_BLOCK_COUNT,
      points: 0,
    });
    expect((await scrollConcept(page, middle)).split).toBeCloseTo(0.5, 2);
    expect((await scrollConcept(page, before)).split).toBe(0);

    await page.evaluate(() => {
      window.sceneTestWebGL.blockDraws.length = 0;
    });
    await gatherParticles(page, -40);
    expect(await blockCount()).toBe(0);
    await page.locator("#concept").evaluate((concept) => {
      window.scrollBy({
        top: concept.getBoundingClientRect().bottom + 10,
        behavior: "instant",
      });
    });
    await expect(canvas).toHaveCSS("visibility", "hidden");
    expect(await blockCount()).toBe(0);
  });

  for (const [width, height] of SCENE_VIEWPORTS) {
    test(`fits the rendered tasks inside concept clear of its text at ${width}x${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await setHardware(page);
      await recordWebGL(page);
      await page.goto("/");
      await startScene(page);
      await expect(page.locator("canvas[data-scene-tier]")).toBeVisible();
      const { before, visible, after } = await conceptSplitPositions(page);
      expect((await scrollConcept(page, before)).split).toBe(0);
      await page.evaluate(() => {
        window.sceneTestReadPixels = true;
      });
      // Sample just inside the viewport, before the columns visibly separate.
      const solid = await scrollConcept(page, visible);
      expect(solid.split).toBeLessThan(0.02);
      if (!solid.bounds) throw new Error("Missing intact task block readback");
      expect(solid.bounds.columns).toBe(1);
      expect(solid.bounds.top).toBeGreaterThanOrEqual(0);
      expect(solid.bounds.bottom).toBeLessThan(height);
      const { bounds: blocks, split } = await scrollConcept(page, after);
      expect(split).toBe(1);
      if (!blocks) throw new Error("Missing task block readback");
      const { text, stage } = await page.evaluate(() => {
        window.sceneTestReadPixels = false;
        return {
          text: document
            .querySelector("[data-concept-content]")!
            .getBoundingClientRect()
            .toJSON() as DOMRect,
          stage: document
            .querySelector("#concept [data-scene-stage]")!
            .getBoundingClientRect()
            .toJSON() as DOMRect,
        };
      });
      expect(blocks.columns).toBe(3);
      expect(solid.bounds.right - solid.bounds.left).toBeLessThan(
        blocks.right - blocks.left,
      );
      expectInside(blocks, stage, 1);
      expect(blocks.bottom).toBeLessThan(height);
      expectClearOf(blocks, text);
    });
  }

  test("draws the split and exposes the tier on first load inside concept", async ({
    page,
  }) => {
    await setHardware(page);
    await recordWebGL(page);
    await page.addInitScript(() => {
      history.scrollRestoration = "manual";
      window.addEventListener("load", () => {
        const concept = document.getElementById("concept")!;
        window.scrollBy({
          top: concept.getBoundingClientRect().bottom - window.innerHeight / 2,
          behavior: "instant",
        });
      });
    });
    await page.goto("/");
    await startScene(page);
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-scene-tier",
      "3",
    );
    const first = await page.evaluate(() => {
      const { blockDraws, pointDraws } = window.sceneTestWebGL;
      return {
        split: blockDraws[0]?.split,
        instances: blockDraws[0]?.instances,
        drewParticles: pointDraws.some(({ count }) => count > 0),
      };
    });
    expect(first).toEqual({
      split: 1,
      instances: TASK_BLOCK_COUNT,
      drewParticles: false,
    });
  });

  test("keeps lazy chunks and particles off the network at tier 0", async ({
    page,
  }) => {
    const chunkRequests = recordChunkRequests(page);
    const particleRequests = recordParticleRequests(page);
    await setHardware(page, 1, 2);
    await page.goto("/");
    await expect(shiftFallback(page)).toBeVisible();
    await tryStartingBlockedScene(page);
    expect(await findSceneChunks(chunkRequests)).toEqual([]);
    expect(particleRequests).toEqual([]);
    await expect(heroFallback(page)).toBeVisible();
    await expect(shiftFallback(page)).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
  });

  test("shows fallback and retains the headings when WebGL is unavailable", async ({
    page,
  }) => {
    await setHardware(page);
    await recordWebGL(page, { available: false });
    await page.goto("/");
    await expect(heroFallback(page)).toBeVisible();
    for (const section of ["shift", "concept"]) {
      const fallback = page.locator(`#${section} [data-scene-stage] img`);
      await expect(fallback).toBeVisible();
      const { bounds, stage } = await fallback.evaluate((image) => ({
        bounds: image.getBoundingClientRect().toJSON() as Rect,
        stage: image
          .closest("[data-scene-stage]")!
          .getBoundingClientRect()
          .toJSON() as Rect,
      }));
      expectInside(bounds, stage);
    }
    await expect(page.locator("canvas")).toHaveCount(0);
    for (const heading of [
      heroText,
      "불안, 소문일까 숫자일까? 직접 보자.",
      "사라지는 일보다, 바뀌는 일이 더 많아.",
      "직업은 하나의 덩어리가 아니야.",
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
    await startScene(page);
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
    await startScene(page);
    await expect(shiftFallback(page)).toBeVisible();
    await expect(heroFallback(page)).toBeVisible();
    await expect(canvas).toHaveCount(0);
    expect(didAbort).toBe(true);
    await expect
      .poll(() => webGLContexts(page))
      .toMatchObject({
        hasDetachedProbe: true,
        liveDetachedContexts: 0,
        liveCanvasContexts: 0,
      });
  });

  test("shows fallback when the renderer fails after a successful WebGL probe", async ({
    page,
  }) => {
    await setHardware(page);
    await recordWebGL(page, { failRenderer: true });
    await page.goto("/");
    await startScene(page);
    await expect(shiftFallback(page)).toBeVisible();
    await expect(heroFallback(page)).toBeVisible();
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect
      .poll(() => webGLContexts(page))
      .toMatchObject({
        rendererContextFailed: true,
        hasDetachedProbe: true,
        liveDetachedContexts: 0,
        liveCanvasContexts: 0,
      });
  });

  test("unmounts the canvas and shows fallback when its context is lost", async ({
    page,
  }) => {
    await setHardware(page);
    await recordWebGL(page);
    await page.goto("/");
    await startScene(page);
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
    await startScene(page);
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
      .toBe(TIER_3_PARTICLE_COUNT);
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
