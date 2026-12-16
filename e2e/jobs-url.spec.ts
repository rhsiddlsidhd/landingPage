import { expect, test } from "@playwright/test";

const site = "https://ai-jobs-vs.vercel.app";
const pairUrl = "/jobs?j=nurse,software-developer";
const pairImage = "/results/nurse-vs-software-developer/opengraph-image";
const singleUrl = "/jobs?j=nurse";
const singleTitle = "간호사, AI 영향도는?";

test("serves a canonical comparison with public metadata and an internal OG image", async ({
  page,
}) => {
  const response = await page.goto(pairUrl);
  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL(pairUrl);
  await expect(page).toHaveTitle("간호사 vs 소프트웨어 개발자, AI 영향도는?");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    site + pairUrl,
  );
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    "content",
    site + pairUrl,
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    site + pairImage,
  );
});

test("serves a single job with one card and a single-job description", async ({
  page,
}) => {
  const response = await page.goto(singleUrl);
  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL(singleUrl);
  await expect(page).toHaveTitle(singleTitle);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    site + singleUrl,
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "간호사의 평균 AI 영향도와 업무별 점수를 확인해 보세요.",
  );
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(singleTitle);
  await expect(main.getByRole("article")).toHaveCount(1);
  await expect(
    main.getByRole("article", { name: "간호사", exact: true }),
  ).toBeVisible();
  await expect(
    main.getByRole("link", { name: "다른 직업 고르기" }),
  ).toHaveAttribute("href", "/#compare");
});

for (const [path, target] of [
  ["/jobs?j=software-developer,nurse", pairUrl],
  ["/jobs?j=nurse,%20software-developer&ref=home", `${pairUrl}&ref=home`],
  ["/vs/nurse-vs-software-developer", pairUrl],
  ["/vs/nurse-vs-software-developer/opengraph-image", pairImage],
]) {
  test(`permanently redirects ${path} to ${target}`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(new URL(response.headers().location, response.url()).href).toBe(
      new URL(target, response.url()).href,
    );
  });
}

for (const path of [
  "/jobs?j=nurse,nurse",
  "/jobs?j=a",
  "/jobs?j=x,y,z,w",
  "/jobs",
  "/results/software-developer-vs-nurse",
]) {
  test(`returns 404 for ${path}`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(404);
    expect(response.headers()["x-pair-check"]).toBe("404");
  });
}

for (const path of [pairImage, "/results/nurse/opengraph-image"]) {
  test(`serves ${path} as a PNG`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/^image\/png\b/);
  });
}

test("opens a single job from the landing page compare tool", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const compare = page.locator("#compare");
  await compare.scrollIntoViewIfNeeded();
  await expect(
    compare.getByRole("button", { name: "비교하기", exact: true }),
  ).toBeDisabled();
  await compare.getByRole("button", { name: "간호사", exact: true }).click();
  const submit = compare.getByRole("button", {
    name: "결과 보기",
    exact: true,
  });
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page).toHaveURL(singleUrl);
  await expect(page).toHaveTitle(singleTitle);
});
