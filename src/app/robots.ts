import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/config";
import { getSettings } from "@/server/settings";
export const dynamic = "force-dynamic";
export default async function robots(): Promise<MetadataRoute.Robots> {
  if ((await getSettings()).demoMode) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/cart", "/checkout", "/account", "/orders"] }, sitemap: `${siteUrl}/sitemap.xml` };
}
