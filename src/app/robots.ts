import type { MetadataRoute } from "next";
import { SITE_DATA } from "@/data/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/cms/", "/crm/", "/sequences/", "/users/", "/api/"],
    },
    sitemap: `https://${SITE_DATA.domain}/sitemap.xml`,
  };
}
