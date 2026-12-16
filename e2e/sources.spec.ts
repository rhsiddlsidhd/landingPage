import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

const englishDisclaimer =
  "This adaptation has not been prepared, reviewed or endorsed by the ILO";

const sourceUrls = [
  "https://doi.org/10.54394/HETP0387",
  "https://creativecommons.org/licenses/by/4.0/",
  "https://www.ilo.org/sites/default/files/2025-05/WP140_web.pdf",
  "https://www.bok.or.kr/portal/bbs/P0002353/view.do?nttId=10089704&menuNo=200433",
  "https://www.bok.or.kr/portal/bbs/P0002353/view.do?menuNo=200433&nttId=11063845",
  "https://www.bok.or.kr/portal/bbs/P0002353/view.do?nttId=11064752&menuNo=200433",
  "https://www3.weforum.org/docs/WEF_Future_of_Jobs_Report_2025.pdf",
];

test("serves the citations, disclaimer and methodology in the landing HTML", async ({
  request,
}) => {
  const response = await request.get("/");
  expect(response.ok()).toBe(true);
  // Exclude the serialized React payload so only the HTML counts.
  const html = (await response.text()).replace(
    /<script\b[^>]*>[\s\S]*?<\/script>/gi,
    "",
  );

  for (const text of [
    "Gmyrek",
    "CC BY 4.0",
    englishDisclaimer,
    "이 페이지는 국제노동기구(ILO) 저작물을 각색한 것이에요",
    "일자리가 사라질 확률이나 미래 예측이 아니에요",
  ]) {
    expect(html).toContain(text);
  }
});

test("shows the FAQ, disclaimer and touch-sized source links", async ({
  page,
}) => {
  await page.goto("/");

  const sources = page.locator("#sources");
  const questions = sources.getByRole("heading", { level: 4 });
  await expect(questions).toHaveCount(4);
  await expect(sources.locator("img")).toHaveCount(0);
  await expect(
    sources.locator("blockquote p").filter({ hasText: englishDisclaimer }),
  ).toHaveAttribute("lang", "en");

  for (const url of sourceUrls) {
    await expect(sources.locator(`a[href="${url}"]`)).toBeVisible();
  }

  for (const link of await sources.getByRole("link").all()) {
    const box = await link.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
});
