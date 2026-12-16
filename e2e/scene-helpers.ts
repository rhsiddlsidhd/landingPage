import { errors, type Page } from "@playwright/test";

export async function startScene(page: Page, { waitForCanvas = false } = {}) {
  await page.waitForLoadState("load");
  await page.waitForLoadState("networkidle");
  const canvas = page.locator("#scene-sections canvas");
  const dispatch = () =>
    page.evaluate(() => window.dispatchEvent(new Event("pointerdown")));
  await dispatch();
  try {
    await canvas.waitFor({ state: "attached", timeout: 2_000 });
  } catch (error) {
    if (!(error instanceof errors.TimeoutError)) throw error;
    await dispatch();
  }
  if (waitForCanvas) {
    await canvas.waitFor({ state: "attached", timeout: 15_000 });
  }
}

export async function setHardware(page: Page, memory?: number, cores?: number) {
  await page.addInitScript(
    ({ memory, cores }) => {
      if (memory !== undefined) {
        Object.defineProperty(navigator, "deviceMemory", { get: () => memory });
      }
      if (cores !== undefined) {
        Object.defineProperty(navigator, "hardwareConcurrency", {
          get: () => cores,
        });
      }
    },
    { memory, cores },
  );
}
