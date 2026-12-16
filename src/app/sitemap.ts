import type { MetadataRoute } from "next";
import { getPopularPairs } from "@/lib/popular-pairs";
import { SITE_URL } from "@/lib/site";

// Only the landing page and the prebuilt popular pairs (#46).
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL.href },
    ...getPopularPairs().map(({ pair }) => ({
      url: new URL(`/vs/${pair}`, SITE_URL).href,
    })),
  ];
}
