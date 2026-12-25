import { asc, eq } from "drizzle-orm";
import type { ProductInput } from "@/components/admin/product-form";
import { db, productImages, products, variants } from "@/db";
import { getCategories } from "./catalog";

export async function categoryOptions() {
  const all = await getCategories();
  const label = (id: string | null): string => { const c = all.find((x) => x.id === id); return c ? (c.parentId ? `${label(c.parentId)} / ${c.name}` : c.name) : ""; };
  return all.map((c) => ({ id: c.id, label: label(c.id) })).sort((a, b) => a.label.localeCompare(b.label, "ar"));
}
export async function loadProductForm(id: string): Promise<(ProductInput & { slugPath: string }) | null> {
  const [p] = await db.select().from(products).where(eq(products.id, id));
  if (!p) return null;
  const [imgs, vs] = await Promise.all([db.select().from(productImages).where(eq(productImages.productId, id)).orderBy(asc(productImages.sort)), db.select().from(variants).where(eq(variants.productId, id)).orderBy(asc(variants.sort))]);
  return {
    id: p.id, name: p.name, nameEn: p.nameEn, slug: p.slug, slugPath: `/p/${p.slug}`, description: p.description, categoryId: p.categoryId, price: String(p.basePrice / 100), discount: String(p.discountPercent), status: p.status, featured: p.featured, unit: p.unit, specs: p.specs,
    images: imgs.map((i) => ({ url: i.url, color: i.color })), variants: vs.map((v) => ({ id: v.id, sku: v.sku, color: v.color, colorHex: v.colorHex || "#1d1a5b", size: v.size, price: v.price === null ? "" : String(v.price / 100), stock: String(v.stock) })),
  };
}
