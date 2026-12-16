import type { MetadataRoute } from "next";
import { jobsPath } from "@/lib/pair";
import { getPopularResults } from "@/lib/popular-results";
import { SITE_URL } from "@/lib/site";

// Only the landing page and the prebuilt popular results.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL.href },
    ...getPopularResults().map(({ pair }) => ({
      url: new URL(jobsPath(pair), SITE_URL).href,
    })),
  ];
}
