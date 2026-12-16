import { expect, test } from "@playwright/test";

const site = "https://ai-jobs-vs.vercel.app";
// The ten most popular jobs by popular_rank in data/mapping/jobs.csv.
const popularSlugs = [
  "secondary-teacher",
  "nurse",
  "athlete",
  "hairdresser",
  "police-officer",
  "office-clerk",
  "doctor",
  "life-scientist",
  "chef",
  "chief-executive",
];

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
  expect(body).toContain("/jobs?j=nurse,secondary-teacher</loc>");
  const urls = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) =>
    decodeURIComponent(url),
  );
  const expected = [
    `${site}/`,
    ...popularSlugs.flatMap((slug, index) => [
      `${site}/jobs?j=${slug}`,
      ...popularSlugs
        .slice(index + 1)
        .map((other) => `${site}/jobs?j=${[slug, other].sort().join(",")}`),
    ]),
  ];
  expect(expected).toHaveLength(56);
  expect([...urls].sort()).toEqual([...expected].sort());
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
