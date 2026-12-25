import type { Metadata } from "next";
import { sql } from "drizzle-orm";
import { CategoryManager } from "@/components/admin/category-manager";
import { db, products } from "@/db";
import { requireAdmin } from "@/server/auth";
import { getCategories } from "@/server/catalog";
export const metadata: Metadata = { title: "الأقسام" };
export default async function Page() {
  await requireAdmin();
  const [cats, n] = await Promise.all([getCategories(), db.select({ id: products.categoryId, n: sql<number>`count(*)` }).from(products).groupBy(products.categoryId)]);
  const own = new Map(n.map((x) => [x.id, Number(x.n)])), total = (id: string): number => (own.get(id) ?? 0) + cats.filter((c) => c.parentId === id).reduce((s, c) => s + total(c.id), 0);
  return <CategoryManager cats={cats.map((c) => ({ ...c, products: total(c.id) }))} />;
}
