import { flatten, getCategoryTree, listProducts } from "@/server/catalog";
import { normalizeArabic, searchTokens } from "@/lib/text";
import { route } from "@/server/http";
export const GET = route({}, async ({ req }) => {
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 80);
  const tokens = searchTokens(q);
  if (!tokens.length) return { products: [], categories: [], total: 0 };
  const [res, tree] = await Promise.all([listProducts({ q, perPage: 5 }), getCategoryTree()]);
  const cats = flatten(tree).filter((c) => c.count > 0 && tokens.every((t) => normalizeArabic(`${c.name} ${c.nameEn}`).includes(t))).slice(0, 3);
  return { products: res.items, categories: cats.map((c) => ({ slug: c.slug, name: c.name })), total: res.total };
});
