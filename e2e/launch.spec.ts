import { expect, test } from "@playwright/test";
import { getPopularResults } from "../src/lib/popular-results.ts";

const site = "https://ai-jobs-vs.vercel.app";

test("serves robots.txt that points at the sitemap", async ({ request }) => {
  const response = await request.get("/robots.txt");
  expect(response.ok()).toBe(true);
  const body = await response.text();
  expect(body).toContain("User-Agent: *");
  expect(body).toContain("Allow: /");
  expect(body).toContain(`Sitemap: ${site}/sitemap.xml`);
});

test("lists only the landing page and popular single and paired jobs in the sitemap", async ({
  request,
}) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBe(true);
  const body = await response.text();
  expect(body).toContain("/jobs?j=nurse,software-developer</loc>");
  const urls = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(([, url]) => decodeURIComponent(url))
    .sort();
  const expected = [
    `${site}/`,
    ...getPopularResults().map(
      ({ pair }) => `${site}/jobs?j=${pair.replaceAll("-vs-", ",")}`,
    ),
  ].sort();
  expect(expected).toHaveLength(56);
  expect(urls).toEqual(expected);
});

test("serves the favicon and icons", async ({ request }) => {
  for (const [path, type] of [
    ["/favicon.ico", "image/"],
    ["/icon.svg", "image/svg+xml"],
    ["/apple-icon.png", "image/png"],
  ]) {
    const response = await request.get(path);
    expect(response.ok(), path).toBe(true);
    expect(response.headers()["content-type"], path).toContain(type);
  }
});
