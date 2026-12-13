import type { MetadataRoute } from "next";
import { resolveAppBaseUrl } from "@/lib/utils";

export default function robots(): MetadataRoute.Robots {
  const origin = resolveAppBaseUrl();
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/analyze", "/methodology", "/report/"],
      disallow: ["/api/"],
    },
    sitemap: `${origin}/sitemap.xml`,
  };
}

