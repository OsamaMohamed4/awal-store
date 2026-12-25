import { and, asc, inArray, like, sql } from "drizzle-orm";
import { db, products } from "@/db";
import { searchTokens } from "@/lib/text";
import { getCategories } from "@/server/catalog";
import { route } from "@/server/http";
/** قايمة مختصرة لاختيار منتجات الحملة */
export const GET = route({ auth: "admin" }, async ({ req }) => {
  const s = req.nextUrl.searchParams, w = searchTokens(s.get("q")?.slice(0, 80) ?? "").map((t) => like(products.searchText, `%${t}%`)), root = s.get("category");
  if (root) { const cats = await getCategories(), ids = [root]; for (let i = 0; i < ids.length; i++) ids.push(...cats.filter((c) => c.parentId === ids[i]).map((c) => c.id)); w.push(inArray(products.categoryId, ids)); }
  return db.select({ id: products.id, name: products.name, basePrice: products.basePrice, discountPercent: products.discountPercent, status: products.status, image: sql<string | null>`(select i.url from product_images i where i.product_id = products.id order by i.sort limit 1)` }).from(products).where(and(...w)).orderBy(asc(products.name)).limit(120);
});
