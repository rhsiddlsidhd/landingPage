import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

const heroCta = "바로 비교하기";
const ctaNames = [heroCta, "네 직업은 어느 쪽일까?", "다른 직업도 비교해 봐"];

for (const name of ctaNames) {
  test(`"${name}" moves keyboard focus to the compare section`, async ({
    page,
  }) => {
    await page.goto("/");

    const cta = page.getByRole("link", { name, exact: true });
    if (name === heroCta) {
      await expect(cta).toBeInViewport();
    }
    const ctaBox = await cta.boundingBox();
    expect(ctaBox?.width).toBeGreaterThanOrEqual(44);
    expect(ctaBox?.height).toBeGreaterThanOrEqual(44);

    await cta.focus();
    await cta.press("Enter");
    await expect(page).toHaveURL(/#compare$/);

    const compare = page.locator("#compare");
    await expect
      .poll(() =>
        compare.evaluate((section) => section.contains(document.activeElement)),
      )
      .toBe(true);

    const heading = compare.getByRole("heading", {
      name: "관심 직업 3개, 나란히 놓고 보자.",
      exact: true,
    });
    await expect(heading).toBeInViewport();
    const headerHeight = await page
      .getByRole("banner")
      .evaluate((header) => header.getBoundingClientRect().height);
    const headingBox = await heading.boundingBox();
    expect(headingBox?.y).toBeGreaterThanOrEqual(headerHeight);
  });
}
