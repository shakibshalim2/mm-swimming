import type { MetadataRoute } from "next";
import { site } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  // Demo deploys (Render) must stay out of search engines
  if (process.env.DEMO_NOINDEX === "1") return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/checkout", "/order/"] },
    sitemap: new URL("/sitemap.xml", site.url).toString(),
  };
}
