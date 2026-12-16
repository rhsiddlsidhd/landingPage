import { expect, test, type Locator } from "@playwright/test";

async function readProgress(progress: Locator, fraction: number) {
  return progress.evaluate(async (element, position) => {
    const bottom = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: bottom * position, behavior: "instant" });
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });

    const transform = getComputedStyle(element).transform;
    // The base style is scaleX(0), so "none" means the bar lost its transform.
    return transform === "none" ? NaN : new DOMMatrixReadOnly(transform).a;
  }, fraction);
}

test("keeps landing page content readable with or without scroll-driven motion", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { get: () => 2 });
  });
  const response = await page.goto("/");
  expect(response?.ok()).toBe(true);

  const supportsScrollTimeline = await page.evaluate(() =>
    CSS.supports("animation-timeline: scroll()"),
  );
  testInfo.annotations.push({
    type: "scroll-driven animations",
    description: supportsScrollTimeline
      ? "supported"
      : "progress bar hidden: scroll-driven animations unsupported",
  });

  const progress = page.locator(".site-header-progress");
  const halfway = await readProgress(progress, 0.5);
  const bottom = await readProgress(progress, 1);
  if (supportsScrollTimeline) {
    expect.soft(halfway).toBeGreaterThan(0.2);
    expect.soft(halfway).toBeLessThan(0.9);
    expect.soft(bottom).toBeGreaterThan(0.95);
  } else {
    expect.soft(halfway).toBe(0);
    expect.soft(bottom).toBe(0);
  }

  const reveals = await page.locator(".section-reveal").all();
  expect(reveals.length).toBeGreaterThan(0);

  if (supportsScrollTimeline) {
    // Just inside the entry range (entry 0% to 120px) the reveal is still faded.
    const entering = await reveals[reveals.length - 1].evaluate(
      async (element) => {
        const top = element.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({
          top: top - window.innerHeight + 20,
          behavior: "instant",
        });
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });
        return Number(getComputedStyle(element).opacity);
      },
    );
    expect.soft(entering, "Section reveal while entering").toBeLessThan(0.99);
  }
  for (const [index, reveal] of reveals.entries()) {
    const opacity = await reveal.evaluate(async (element) => {
      element.scrollIntoView({ block: "center", behavior: "instant" });
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
      return Number(getComputedStyle(element).opacity);
    });
    expect
      .soft(opacity, `Section reveal ${index + 1}`)
      .toBeGreaterThanOrEqual(0.99);
  }
});
