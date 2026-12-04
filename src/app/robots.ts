import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        // One group for every crawler, including Googlebot and
        // Mediapartners-Google (the AdSense crawler): all public content
        // is allowed; only utility/auth/API paths are excluded.
        userAgent: "*",
        allow: "/",
        disallow: [
          "/studio/",
          "/login",
          "/login/",
          "/checkout",
          "/checkout/",
          "/dashboard",
          "/dashboard/",
          "/premium",
          "/premium/",
          "/u/",
          "/api/",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
