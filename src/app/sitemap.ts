import type { MetadataRoute } from "next";
import { resolveAppBaseUrl } from "@/lib/utils";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = resolveAppBaseUrl();
  const lastModified = new Date("2026-12-13");

  return [
    {
      url: `${origin}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${origin}/analyze`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${origin}/methodology`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];
}

