import { cache } from "react";
import { and, asc, desc, eq, inArray, like, ne, sql, type SQL } from "drizzle-orm";
import { campaignItems, campaigns, categories, db, productImages, products, variants, type DbOrTx } from "@/db";
import { BIG_FROM, bestDiscount, discounted, ROUND_BIG, ROUND_SMALL } from "@/lib/pricing";
import { searchTokens, sizeLabel } from "@/lib/text";

export type Category = typeof categories.$inferSelect;
export type CategoryNode = Category & { children: CategoryNode[]; count: number };
export type CampaignRef = { id: string; slug: string; name: string; color: string; endsAt: number };
export type Card = {
  id: string; slug: string; name: string; unit: string; image: string | null; price: number; listPrice: number; percent: number;
  campaign: CampaignRef | null; status: "published" | "draft" | "unavailable"; stock: number; variantCount: number; variantId: string | null;
  priceVaries: boolean; category: string; colors: string[]; optionHint: string;
};

/* ---------- الأقسام ---------- */
export const getCategories = cache((): Promise<Category[]> => db.select().from(categories).orderBy(asc(categories.sort), asc(categories.name)));

export const getCategoryTree = cache(async (): Promise<CategoryNode[]> => {
  const [all, counts] = await Promise.all([
    getCategories(),
    db.select({ id: products.categoryId, n: sql<number>`count(*)` }).from(products).where(ne(products.status, "draft")).groupBy(products.categoryId),
  ]);
  const own = new Map(counts.map((c) => [c.id, Number(c.n)]));
  const build = (parentId: string | null): CategoryNode[] =>
    all.filter((c) => c.parentId === parentId && c.active).map((c) => {
      const children = build(c.id);
      return { ...c, children, count: (own.get(c.id) ?? 0) + children.reduce((s, x) => s + x.count, 0) };
    });
  return build(null);
});
export function flatten(nodes: CategoryNode[]): CategoryNode[] { return nodes.flatMap((n) => [n, ...flatten(n.children)]); }
export const descendantIds = (n: CategoryNode): string[] => [n.id, ...n.children.flatMap(descendantIds)];
export function pathTo(nodes: CategoryNode[], id: string): CategoryNode[] {
  for (const n of nodes) {
    if (n.id === id) return [n];
    const p = pathTo(n.children, id);
    if (p.length) return [n, ...p];
  }
  return [];
}

/* ---------- السعر الفعلي في SQL (للترتيب والفلترة) ---------- */
const campaignPct = (now: number) => sql<number>`coalesce((select max(ci.discount_percent) from campaign_items ci join campaigns c on c.id = ci.campaign_id where ci.product_id = products.id and c.state = 'published' and c.starts_at <= ${now} and c.ends_at >= ${now}), 0)`;
const effectivePct = (now: number) => sql<number>`max(products.discount_percent, ${campaignPct(now)})`;
const effectivePrice = (now: number) => {
  const raw = sql`(products.base_price * (100.0 - ${effectivePct(now)}) / 100)`;
  const round = (step: number) => sql`cast(round(${raw} / ${step}) as integer) * ${step}`;
  return sql<number>`(case when ${effectivePct(now)} <= 0 then products.base_price when ${raw} >= ${BIG_FROM} then ${round(ROUND_BIG)} else ${round(ROUND_SMALL)} end)`;
};

/** أعلى خصم حملة شغالة دلوقتي لكل منتج */
export async function activeCampaignMap(ids: string[], tx: DbOrTx = db, now = Date.now()) {
  const map = new Map<string, CampaignRef & { percent: number }>();
  if (!ids.length) return map;
  const rows = await tx.select({ productId: campaignItems.productId, percent: campaignItems.discountPercent, id: campaigns.id, slug: campaigns.slug, name: campaigns.name, color: campaigns.color, endsAt: campaigns.endsAt })
    .from(campaignItems).innerJoin(campaigns, eq(campaigns.id, campaignItems.campaignId))
    .where(and(inArray(campaignItems.productId, ids), eq(campaigns.state, "published"), sql`${campaigns.startsAt} <= ${now}`, sql`${campaigns.endsAt} >= ${now}`));
  for (const { productId, ...r } of rows) if (r.percent > (map.get(productId)?.percent ?? 0)) map.set(productId, r);
  return map;
}

export async function getCards(ids: string[]): Promise<Card[]> {
  if (!ids.length) return [];
  const [rows, imgs, vars, camps] = await Promise.all([
    db.select({ p: products, category: categories.name }).from(products).innerJoin(categories, eq(categories.id, products.categoryId)).where(inArray(products.id, ids)),
    db.select().from(productImages).where(inArray(productImages.productId, ids)).orderBy(asc(productImages.sort)),
    db.select().from(variants).where(inArray(variants.productId, ids)).orderBy(asc(variants.sort)),
    activeCampaignMap(ids),
  ]);
  const byId = new Map(rows.map(({ p, category }) => {
    const v = vars.filter((x) => x.productId === p.id), c = camps.get(p.id);
    const percent = bestDiscount(p.discountPercent, c?.percent ?? 0);
    const colors = [...new Set(v.map((x) => x.colorHex).filter(Boolean))], sizes = new Set(v.map((x) => x.size).filter(Boolean));
    const card: Card = {
      id: p.id, slug: p.slug, name: p.name, unit: p.unit, status: p.status, category, percent, colors,
      image: imgs.find((i) => i.productId === p.id)?.url ?? null,
      listPrice: p.basePrice, price: discounted(p.basePrice, percent),
      campaign: c && c.percent >= p.discountPercent ? { id: c.id, slug: c.slug, name: c.name, color: c.color, endsAt: c.endsAt } : null,
      stock: v.reduce((s, x) => s + x.stock, 0), variantCount: v.length, variantId: v.length === 1 ? v[0].id : null,
      priceVaries: v.some((x) => x.price !== null && x.price !== p.basePrice),
      optionHint: sizes.size > 1 ? `اختار ${sizeLabel([...sizes][0])}` : colors.length > 1 ? "اختار اللون" : "شوف الاختيارات",
    };
    return [p.id, card] as const;
  }));
  return ids.map((i) => byId.get(i)).filter((c): c is Card => !!c);
}

/* ---------- قائمة المنتجات ---------- */
export const SORTS = { newest: "الأحدث", discount: "الأعلى خصم", "price-asc": "السعر من الأقل", "price-desc": "السعر من الأعلى" } as const;
export type Sort = keyof typeof SORTS;
export type ListFilters = {
  categoryIds?: string[]; q?: string; min?: number; max?: number; deals?: boolean; inStock?: boolean; colors?: string[]; sizes?: string[];
  featured?: boolean; exclude?: string; sort?: Sort; page?: number; perPage?: number; campaignId?: string;
};

function conditions(f: ListFilters, now: number): SQL[] {
  const w: SQL[] = [ne(products.status, "draft")];
  if (f.categoryIds) w.push(f.categoryIds.length ? inArray(products.categoryId, f.categoryIds) : sql`0`);
  if (f.q) for (const t of searchTokens(f.q)) w.push(like(products.searchText, `%${t}%`));
  if (f.min) w.push(sql`${effectivePrice(now)} >= ${f.min}`);
  if (f.max) w.push(sql`${effectivePrice(now)} <= ${f.max}`);
  if (f.deals) w.push(sql`${effectivePct(now)} > 0`);
  if (f.featured) w.push(eq(products.featured, true));
  if (f.exclude) w.push(ne(products.id, f.exclude));
  if (f.inStock) w.push(sql`products.status = 'published' and exists (select 1 from product_variants v where v.product_id = products.id and v.stock > 0)`);
  const list = (xs: string[]) => sql.join(xs.map((x) => sql`${x}`), sql`, `);
  if (f.colors?.length) w.push(sql`exists (select 1 from product_variants v where v.product_id = products.id and v.color in (${list(f.colors)}))`);
  if (f.sizes?.length) w.push(sql`exists (select 1 from product_variants v where v.product_id = products.id and v.stock > 0 and v.size in (${list(f.sizes)}))`);
  if (f.campaignId) w.push(sql`exists (select 1 from campaign_items ci where ci.product_id = products.id and ci.campaign_id = ${f.campaignId})`);
  return w;
}

export async function listProducts(f: ListFilters) {
  const now = Date.now(), perPage = f.perPage ?? 24, page = Math.max(1, f.page ?? 1), where = and(...conditions(f, now));
  const order: SQL[] = {
    newest: [desc(products.createdAt)], discount: [desc(effectivePct(now)), desc(products.createdAt)],
    "price-asc": [asc(effectivePrice(now))], "price-desc": [desc(effectivePrice(now))],
  }[f.sort ?? "newest"];
  const [rows, [{ n }]] = await Promise.all([
    db.select({ id: products.id }).from(products).where(where).orderBy(sql`products.status = 'unavailable'`, ...order, asc(products.id)).limit(perPage).offset((page - 1) * perPage),
    db.select({ n: sql<number>`count(*)` }).from(products).where(where),
  ]);
  return { items: await getCards(rows.map((r) => r.id)), total: Number(n), page, pages: Math.max(1, Math.ceil(Number(n) / perPage)) };
}

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
export async function getFacets(categoryIds?: string[], q?: string) {
  const rows = await db.selectDistinct({ color: variants.color, hex: variants.colorHex, size: variants.size }).from(variants)
    .innerJoin(products, eq(products.id, variants.productId)).where(and(...conditions({ categoryIds, q }, Date.now())));
  const colors = new Map<string, string>();
  for (const r of rows) if (r.color && !colors.has(r.color)) colors.set(r.color, r.hex);
  const rank = (s: string) => (SIZE_ORDER.includes(s) ? SIZE_ORDER.indexOf(s) : 100 + (parseFloat(s) || 0));
  return { colors: [...colors].map(([name, hex]) => ({ name, hex })), sizes: [...new Set(rows.map((r) => r.size).filter(Boolean))].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, "ar")) };
}

/* ---------- تفاصيل منتج ---------- */
export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProduct>>>;
export const getProduct = cache(async (slug: string, includeDraft = false) => {
  const [p] = await db.select().from(products).where(eq(products.slug, slug));
  if (!p || (p.status === "draft" && !includeDraft)) return null;
  const [images, vars, camps] = await Promise.all([
    db.select().from(productImages).where(eq(productImages.productId, p.id)).orderBy(asc(productImages.sort)),
    db.select().from(variants).where(eq(variants.productId, p.id)).orderBy(asc(variants.sort)),
    activeCampaignMap([p.id]),
  ]);
  const c = camps.get(p.id) ?? null, percent = bestDiscount(p.discountPercent, c?.percent ?? 0);
  return {
    ...p, images, percent, campaign: c && c.percent >= p.discountPercent ? c : null,
    variants: vars.map((v) => ({ id: v.id, sku: v.sku, color: v.color, colorHex: v.colorHex, size: v.size, stock: v.stock, listPrice: v.price ?? p.basePrice, price: discounted(v.price ?? p.basePrice, percent) })),
  };
});

/* ---------- الحملات ---------- */
export type Campaign = typeof campaigns.$inferSelect;
export const getActiveCampaigns = cache((): Promise<Campaign[]> => {
  const now = Date.now();
  return db.select().from(campaigns).where(and(eq(campaigns.state, "published"), sql`${campaigns.startsAt} <= ${now}`, sql`${campaigns.endsAt} >= ${now}`)).orderBy(asc(campaigns.endsAt), desc(campaigns.startsAt));
});
export const getCampaign = cache(async (slug: string) => {
  const [c] = await db.select().from(campaigns).where(and(eq(campaigns.slug, slug), ne(campaigns.state, "draft")));
  return c ?? null;
});
export const getPublicCampaigns = cache((): Promise<Campaign[]> => db.select().from(campaigns).where(eq(campaigns.state, "published")).orderBy(desc(campaigns.startsAt)));
export async function campaignProductIds(campaignId: string) {
  const rows = await db.select({ id: campaignItems.productId }).from(campaignItems).innerJoin(products, eq(products.id, campaignItems.productId))
    .where(and(eq(campaignItems.campaignId, campaignId), ne(products.status, "draft"))).orderBy(asc(campaignItems.sort));
  return rows.map((r) => r.id);
}
