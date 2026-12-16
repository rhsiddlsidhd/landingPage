import { expect, test } from "@playwright/test";

const resultUrl = "/jobs?j=doctor,nurse";
const resultTitle = "의사 vs 간호사, AI 영향도는?";
const scorePattern = /^(?:0|1)\.\d{2}$/;
const complete = "공유 완료";

test("renders doctor and nurse cards with descending task scores and a compare link", async ({
  page,
}) => {
  await page.goto(resultUrl);
  await expect(page).toHaveTitle(resultTitle);
  for (const selector of [
    'meta[property="og:title"]',
    'meta[property="og:image:alt"]',
    'meta[name="twitter:title"]',
  ]) {
    await expect(page.locator(selector)).toHaveAttribute(
      "content",
      resultTitle,
    );
  }
  const main = page.getByRole("main");
  await expect(main.getByRole("article")).toHaveCount(2);

  for (const name of ["의사", "간호사"]) {
    const card = main.getByRole("article", { name, exact: true });
    await expect(
      card.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    await expect(card.getByText("요약 영향도", { exact: true })).toBeVisible();
    await expect(
      card.locator('p:text-is("요약 영향도") + p').locator("span"),
    ).toHaveText([scorePattern, /^영향도 (낮음|보통|높음|매우 높음)$/]);

    const tasks = card.getByRole("listitem");
    const scores = await tasks.getByText(scorePattern).allInnerTexts();
    expect(scores.length).toBeGreaterThan(1);
    await expect(tasks).toHaveCount(scores.length);
    const numbers = scores.map(Number);
    expect(numbers).toEqual(numbers.toSorted((a, b) => b - a));
  }

  await expect(
    main.getByRole("link", { name: "다른 직업 비교하기", exact: true }),
  ).toHaveAttribute("href", "/#compare");
});

test("renders three job cards without horizontal overflow at 360px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/jobs?j=doctor,nurse,software-developer");
  await expect(page).toHaveTitle(
    "의사 vs 간호사 vs 소프트웨어 개발자, AI 영향도는?",
  );
  const cards = page.getByRole("main").getByRole("article");
  await expect(cards).toHaveCount(3);
  for (const name of ["의사", "간호사", "소프트웨어 개발자"]) {
    await expect(
      cards.and(page.getByRole("article", { name, exact: true })),
    ).toBeVisible();
  }
  const scrollWidth = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollWidth;
  });
  expect(scrollWidth).toBeLessThanOrEqual(360);
});

// Only webtoon-artist and visual-artist share an ISCO-08 code (2651) among the 64 jobs; same-isco-pairs.test.ts covers the note logic.

for (const { name, share, copyFails, status, calls } of [
  {
    name: "reports native share success and keeps focus",
    share: "resolve",
    status: complete,
    calls: ["share"],
  },
  {
    name: "keeps status empty and retains focus after native share cancellation",
    share: "AbortError",
    status: "",
    calls: ["share"],
  },
  {
    name: "copies the link and keeps focus after native share is denied",
    share: "NotAllowedError",
    status: complete,
    calls: ["share", "clipboard"],
  },
  {
    name: "reports clipboard success and keeps focus when native share is unavailable",
    status: complete,
    calls: ["clipboard"],
  },
  {
    name: "reports clipboard failure and keeps focus when native share is unavailable",
    copyFails: true,
    status: "링크를 복사하지 못했어요.",
    calls: ["clipboard"],
  },
]) {
  test(name, async ({ page }) => {
    await page.addInitScript(
      ({ share, copyFails }) => {
        const calls: string[] = [];
        Object.defineProperty(window, "__shareCalls", { value: calls });
        Object.defineProperty(navigator, "share", {
          value: share
            ? async ({ title, url }: ShareData) => {
                calls.push("share");
                Reflect.set(window, "__shareTitle", title);
                Reflect.set(window, "__shareUrl", url);
                if (share !== "resolve") throw new DOMException(share, share);
              }
            : undefined,
        });
        Object.defineProperty(navigator, "clipboard", {
          value: {
            async writeText(url: string) {
              calls.push("clipboard");
              Reflect.set(window, "__shareUrl", url);
              if (copyFails) {
                throw new DOMException("Clipboard blocked", "NotAllowedError");
              }
            },
          },
        });
      },
      { share, copyFails },
    );

    await page.goto(resultUrl);
    const main = page.getByRole("main");
    const button = main.getByRole("button", { name: "공유하기", exact: true });
    const liveRegion = main.locator('[aria-live="polite"]');
    // Keyboard activation establishes focus in both engines, including WebKit.
    await button.press("Enter");

    const readCalls = () =>
      page.evaluate(() => Reflect.get(window, "__shareCalls"));
    await expect.poll(readCalls).toEqual(calls);
    expect(await page.evaluate(() => Reflect.get(window, "__shareUrl"))).toBe(
      `https://ai-jobs-vs.vercel.app${resultUrl}`,
    );
    if (share) {
      expect(
        await page.evaluate(() => Reflect.get(window, "__shareTitle")),
      ).toBe(resultTitle);
    }
    await expect(button).toHaveAttribute("aria-disabled", "false");
    await expect(liveRegion).toBeVisible();
    await expect(liveRegion).toHaveText(status);
    await expect(button).toBeFocused();
  });
}
