import type { MetadataRoute } from "next";
import { ne } from "drizzle-orm";
import { db, products } from "@/db";
import { siteUrl } from "@/lib/config";
import { getCategories, getPublicCampaigns } from "@/server/catalog";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl;
  const [cats, prods, camps] = await Promise.all([getCategories(), db.select({ slug: products.slug, at: products.updatedAt }).from(products).where(ne(products.status, "draft")), getPublicCampaigns()]);
  return [
    ...["", "/deals", "/products"].map((p) => ({ url: base + p })), ...cats.filter((c) => c.active).map((c) => ({ url: `${base}/c/${c.slug}` })),
    ...camps.filter((c) => c.startsAt <= Date.now()).map((c) => ({ url: `${base}/deals/${c.slug}` })), ...prods.map((p) => ({ url: `${base}/p/${p.slug}`, lastModified: new Date(p.at) })),
  ];
}
