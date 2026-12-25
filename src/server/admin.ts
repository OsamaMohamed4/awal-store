import { and, asc, desc, eq, gte, inArray, like, ne, or, sql, type SQL } from "drizzle-orm";
import type { z } from "zod";
import { campaignItems, campaigns, categories, db, orders, productImages, products, users, variants, type DbOrTx, type OrderStatus, ORDER_STATUSES } from "@/db";
import { cairoParts, parseDateInput, startOfDay } from "@/lib/dates";
import { campaignStatus } from "@/lib/pricing";
import { normalizeArabic, searchTokens, slugify } from "@/lib/text";
import type { campaignSchema, categorySchema, productSchema } from "@/lib/validation";
import { AppError } from "./http";

const N = sql<number>`count(*)`;
const num = async (q: Promise<{ n: number }[]>) => Number((await q)[0]?.n ?? 0);

/* ---------- الإحصائيات: كلها من الداتابيز ---------- */
export async function dashboardStats() {
  const now = Date.now(), p = cairoParts(now), today = startOfDay(p.year, p.month, p.day), month = startOfDay(p.year, p.month, 1);
  const live = and(eq(campaigns.state, "published"), sql`${campaigns.startsAt} <= ${now}`, gte(campaigns.endsAt, now));
  const [productCount, published, orderCount, customers, pending, activeCampaigns, ordersToday, byStatus, [rev], lowStock, recent] = await Promise.all([
    num(db.select({ n: N }).from(products)), num(db.select({ n: N }).from(products).where(eq(products.status, "published"))),
    num(db.select({ n: N }).from(orders)), num(db.select({ n: N }).from(users).where(eq(users.role, "customer"))),
    num(db.select({ n: N }).from(orders).where(eq(orders.status, "pending"))), num(db.select({ n: N }).from(campaigns).where(live)),
    num(db.select({ n: N }).from(orders).where(gte(orders.createdAt, today))),
    db.select({ status: orders.status, n: N }).from(orders).groupBy(orders.status),
    db.select({ total: sql<number>`coalesce(sum(${orders.total}), 0)`, n: N }).from(orders).where(and(eq(orders.status, "delivered"), gte(orders.createdAt, month))),
    db.select({ id: products.id, name: products.name, stock: sql<number>`sum(${variants.stock})` }).from(products).innerJoin(variants, eq(variants.productId, products.id))
      .where(eq(products.status, "published")).groupBy(products.id).having(sql`sum(${variants.stock}) <= 5`).orderBy(sql`sum(${variants.stock})`).limit(6),
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(6),
  ]);
  const map = new Map(byStatus.map((b) => [b.status, Number(b.n)]));
  return { productCount, published, orderCount, customers, pending, activeCampaigns, ordersToday, byStatus: ORDER_STATUSES.map((s) => ({ status: s, n: map.get(s) ?? 0 })), deliveredThisMonth: { total: Number(rev.total), n: Number(rev.n) }, lowStock, recent };
}

/* ---------- المنتجات ---------- */
async function uniqueSlug(tx: DbOrTx, table: typeof products | typeof categories | typeof campaigns, wanted: string, ownId?: string) {
  for (let i = 1; ; i++) {
    const s = i === 1 ? wanted : `${wanted}-${i}`;
    const [hit] = await tx.select({ id: table.id }).from(table).where(eq(table.slug, s));
    if (!hit || hit.id === ownId) return s;
  }
}
type ProductInput = z.output<typeof productSchema>;

export async function buildSearchText(tx: DbOrTx, p: { name: string; nameEn: string; description: string; categoryId: string; unit?: string }) {
  const names: string[] = [];
  let id: string | null = p.categoryId;
  while (id) {
    const [c]: (typeof categories.$inferSelect)[] = await tx.select().from(categories).where(eq(categories.id, id));
    if (!c) break;
    names.push(c.name, c.nameEn); id = c.parentId;
  }
  return normalizeArabic([p.name, p.nameEn, p.unit, ...names, p.description].join(" "));
}
export async function saveProduct(input: ProductInput, id?: string) {
  return db.transaction(async (tx) => {
    const [cat] = await tx.select().from(categories).where(eq(categories.id, input.categoryId));
    if (!cat) throw new AppError("التصنيف مش موجود", 422, { categoryId: "اختار التصنيف" });
    const { images, variants: vs, slug, ...rest } = input;
    const row = { ...rest, slug: await uniqueSlug(tx, products, slug || slugify(input.nameEn || ""), id), searchText: await buildSearchText(tx, input) };
    let pid = id;
    if (pid) {
      const done = await tx.update(products).set(row).where(eq(products.id, pid)).returning({ id: products.id });
      if (!done.length) throw new AppError("المنتج مش موجود", 404);
    } else pid = (await tx.insert(products).values(row).returning({ id: products.id }))[0].id;

    await tx.delete(productImages).where(eq(productImages.productId, pid));
    if (images.length) await tx.insert(productImages).values(images.map((im, i) => ({ productId: pid!, url: im.url, color: im.color || null, sort: i })));

    // الاختيارات الموجودة بتتحدث في مكانها عشان السلال والطلبات المرتبطة بيها ماتضيعش
    const old = await tx.select().from(variants).where(eq(variants.productId, pid));
    const keep = new Set(vs.map((v) => v.id).filter(Boolean));
    const gone = old.filter((o) => !keep.has(o.id)).map((o) => o.id);
    if (gone.length) await tx.delete(variants).where(inArray(variants.id, gone));
    for (const o of old) if (keep.has(o.id)) await tx.update(variants).set({ size: `~${o.id}` }).where(eq(variants.id, o.id)); // تفادي تعارض الـ unique أثناء تبديل المقاسات
    for (const [i, v] of vs.entries()) {
      const sku = v.sku || `${row.slug.slice(0, 24).toUpperCase()}-${i + 1}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const [taken] = await tx.select({ id: variants.id }).from(variants).where(eq(variants.sku, sku));
      if (taken && taken.id !== v.id) throw new AppError(`كود المنتج ${sku} مستخدم قبل كده`, 422, { [`variants.${i}.sku`]: "الكود ده مستخدم قبل كده" });
      const data = { sku, color: v.color, colorHex: v.color ? v.colorHex : "", size: v.size, price: v.price, stock: v.stock, sort: i };
      if (v.id && old.some((o) => o.id === v.id)) await tx.update(variants).set(data).where(eq(variants.id, v.id));
      else await tx.insert(variants).values({ ...data, productId: pid });
    }
    return { id: pid, slug: row.slug };
  });
}
export async function adminProducts(f: { q?: string; status?: string; categoryIds?: string[]; page?: number; perPage?: number }) {
  const per = f.perPage ?? 20, page = Math.max(1, f.page ?? 1), w: SQL[] = [];
  if (f.q) for (const t of searchTokens(f.q)) w.push(or(like(products.searchText, `%${t}%`), sql`exists (select 1 from product_variants v where v.product_id = products.id and lower(v.sku) like ${`%${t}%`})`)!);
  if (f.status && ["published", "draft", "unavailable"].includes(f.status)) w.push(eq(products.status, f.status as "draft"));
  if (f.status === "out") w.push(sql`(select coalesce(sum(v.stock), 0) from product_variants v where v.product_id = products.id) = 0`);
  if (f.categoryIds) w.push(f.categoryIds.length ? inArray(products.categoryId, f.categoryIds) : sql`0`);
  const where = and(...w);
  const [rows, total] = await Promise.all([
    db.select({
      id: products.id, slug: products.slug, name: products.name, status: products.status, featured: products.featured, basePrice: products.basePrice, discountPercent: products.discountPercent, category: categories.name, isDemo: products.isDemo,
      stock: sql<number>`(select coalesce(sum(v.stock), 0) from product_variants v where v.product_id = products.id)`, variants: sql<number>`(select count(*) from product_variants v where v.product_id = products.id)`,
      image: sql<string | null>`(select i.url from product_images i where i.product_id = products.id order by i.sort limit 1)`,
    }).from(products).innerJoin(categories, eq(categories.id, products.categoryId)).where(where).orderBy(desc(products.updatedAt), asc(products.id)).limit(per).offset((page - 1) * per),
    num(db.select({ n: N }).from(products).where(where)),
  ]);
  return { items: rows, total, page, pages: Math.max(1, Math.ceil(total / per)) };
}

/* ---------- الأقسام ---------- */
export async function saveCategory(input: z.output<typeof categorySchema>, id?: string) {
  return db.transaction(async (tx) => {
    const all = await tx.select().from(categories);
    if (input.parentId) {
      let cur = all.find((c) => c.id === input.parentId), depth = 1;
      if (!cur) throw new AppError("القسم الرئيسي مش موجود", 422, { parentId: "اختار قسم موجود" });
      while (cur) { if (cur.id === id) throw new AppError("القسم مايصحش يكون جوه نفسه", 422, { parentId: "اختار قسم تاني" }); cur = all.find((c) => c.id === cur!.parentId); depth++; }
      if (depth > 3) throw new AppError("أقصى عمق للتصنيفات 3 مستويات", 422, { parentId: "أقصى عمق 3 مستويات" });
    }
    const row = { ...input, slug: await uniqueSlug(tx, categories, input.slug || slugify(input.nameEn), id) };
    if (!id) return (await tx.insert(categories).values(row).returning())[0];
    const [c] = await tx.update(categories).set(row).where(eq(categories.id, id)).returning();
    if (!c) throw new AppError("القسم مش موجود", 404);
    // اسم القسم جزء من نص البحث: حدث منتجاته
    const ids = [id]; for (let i = 0; i < ids.length; i++) ids.push(...all.filter((x) => x.parentId === ids[i]).map((x) => x.id));
    for (const p of await tx.select().from(products).where(inArray(products.categoryId, ids))) await tx.update(products).set({ searchText: await buildSearchText(tx, p), updatedAt: p.updatedAt }).where(eq(products.id, p.id));
    return c;
  });
}
export async function deleteCategory(id: string) {
  const [kids, prods] = await Promise.all([num(db.select({ n: N }).from(categories).where(eq(categories.parentId, id))), num(db.select({ n: N }).from(products).where(eq(products.categoryId, id)))]);
  if (kids) throw new AppError(`القسم فيه ${kids} تصنيف فرعي. انقلهم أو احذفهم الأول.`, 409);
  if (prods) throw new AppError(`القسم فيه ${prods} منتج. انقلهم لقسم تاني الأول.`, 409);
  await db.delete(categories).where(eq(categories.id, id));
}

/* ---------- الحملات ---------- */
export async function saveCampaign(input: z.output<typeof campaignSchema>, id?: string) {
  return db.transaction(async (tx) => {
    const { items, startDate, endDate, slug, ...rest } = input;
    const startsAt = parseDateInput(startDate), endsAt = parseDateInput(endDate, true), start = cairoParts(startsAt);
    if (input.state === "published" && endsAt < Date.now() && !id) throw new AppError("تاريخ النهاية فات خلاص", 422, { endDate: "اختار تاريخ لسه ماجاش" });
    const row = { ...rest, startsAt, endsAt, slug: await uniqueSlug(tx, campaigns, slug || `offers-${start.year}-${String(start.month).padStart(2, "0")}`, id) };
    let cid = id;
    if (cid) { if (!(await tx.update(campaigns).set(row).where(eq(campaigns.id, cid)).returning({ id: campaigns.id })).length) throw new AppError("الحملة مش موجودة", 404); }
    else cid = (await tx.insert(campaigns).values(row).returning({ id: campaigns.id }))[0].id;
    const known = new Set(items.length ? (await tx.select({ id: products.id }).from(products).where(inArray(products.id, items.map((i) => i.productId)))).map((r) => r.id) : []);
    if (known.size !== items.length) throw new AppError("في منتج في الحملة اتحذف. حدث الصفحة.", 409);
    await tx.delete(campaignItems).where(eq(campaignItems.campaignId, cid));
    if (items.length) await tx.insert(campaignItems).values(items.map((i, sort) => ({ campaignId: cid!, productId: i.productId, discountPercent: i.discountPercent, sort })));
    return { id: cid, slug: row.slug };
  });
}
export async function setCampaignState(id: string, state: "draft" | "published" | "paused") {
  const [c] = await db.select().from(campaigns).where(eq(campaigns.id, id));
  if (!c) throw new AppError("الحملة مش موجودة", 404);
  if (state === "published" && !(await num(db.select({ n: N }).from(campaignItems).where(eq(campaignItems.campaignId, id))))) throw new AppError("ضيف منتجات للحملة قبل نشرها", 409);
  await db.update(campaigns).set({ state }).where(eq(campaigns.id, id));
}
/** ينسخ الحملة للشهر اللي بعدها كمسودة: أسرع طريقة لتجهيز عروض الشهر الجاي */
export async function duplicateCampaign(id: string) {
  const { addMonths, daysInMonth, endOfDay } = await import("@/lib/dates");
  const { MONTHS } = await import("@/lib/format");
  const [c] = await db.select().from(campaigns).where(eq(campaigns.id, id));
  if (!c) throw new AppError("الحملة مش موجودة", 404);
  const s = cairoParts(c.startsAt), n = addMonths(s.year, s.month, 1);
  return db.transaction(async (tx) => {
    const [copy] = await tx.insert(campaigns).values({
      name: `عروض ${MONTHS[n.month - 1]}`, headline: c.headline, description: c.description, color: c.color, state: "draft",
      startsAt: startOfDay(n.year, n.month, 1), endsAt: endOfDay(n.year, n.month, daysInMonth(n.year, n.month)), slug: await uniqueSlug(tx, campaigns, `offers-${n.year}-${String(n.month).padStart(2, "0")}`),
    }).returning();
    const items = await tx.select().from(campaignItems).where(eq(campaignItems.campaignId, id));
    if (items.length) await tx.insert(campaignItems).values(items.map((i) => ({ ...i, campaignId: copy.id })));
    return copy;
  });
}
export async function adminCampaigns() {
  const rows = await db.select({ c: campaigns, products: sql<number>`(select count(*) from campaign_items ci where ci.campaign_id = campaigns.id)`, max: sql<number>`(select coalesce(max(ci.discount_percent), 0) from campaign_items ci where ci.campaign_id = campaigns.id)`, min: sql<number>`(select coalesce(min(ci.discount_percent), 0) from campaign_items ci where ci.campaign_id = campaigns.id)` }).from(campaigns).orderBy(desc(campaigns.startsAt));
  return rows.map((r) => ({ ...r.c, products: Number(r.products), max: Number(r.max), min: Number(r.min), status: campaignStatus(r.c) }));
}

/* ---------- الطلبات والعملاء ---------- */
export async function adminOrders(f: { status?: string; q?: string; page?: number; perPage?: number }) {
  const per = f.perPage ?? 20, page = Math.max(1, f.page ?? 1), w: SQL[] = [];
  if (f.status && (ORDER_STATUSES as readonly string[]).includes(f.status)) w.push(eq(orders.status, f.status as OrderStatus));
  if (f.q?.trim()) { const q = `%${f.q.trim().replace(/[%_]/g, "")}%`; w.push(or(like(orders.number, q.toUpperCase()), like(orders.phone, q), like(orders.customerName, q))!); }
  const where = and(...w);
  const [items, total] = await Promise.all([
    db.select({ o: orders, items: sql<number>`(select coalesce(sum(i.qty), 0) from order_items i where i.order_id = orders.id)` }).from(orders).where(where).orderBy(desc(orders.createdAt)).limit(per).offset((page - 1) * per),
    num(db.select({ n: N }).from(orders).where(where)),
  ]);
  return { items: items.map((r) => ({ ...r.o, itemCount: Number(r.items) })), total, page, pages: Math.max(1, Math.ceil(total / per)) };
}
export type CustomerRow = { key: string; name: string; phone: string; email: string; registered: boolean; orders: number; spent: number; last: number | null };
/** العملاء = أصحاب الحسابات + الزوار اللي طلبوا من غير حساب (مجمعين برقم الموبايل) */
export async function adminCustomers(q = ""): Promise<CustomerRow[]> {
  const spent = sql<number>`coalesce(sum(case when ${orders.status} = 'delivered' then ${orders.total} else 0 end), 0)`, last = sql<number | null>`max(${orders.createdAt})`;
  const [reg, guests] = await Promise.all([
    db.select({ id: users.id, name: users.name, phone: users.phone, email: users.email, at: users.createdAt, n: sql<number>`count(${orders.id})`, spent, last }).from(users).leftJoin(orders, eq(orders.userId, users.id)).where(ne(users.role, "admin")).groupBy(users.id),
    db.select({ phone: orders.phone, name: sql<string>`max(${orders.customerName})`, email: sql<string>`max(${orders.email})`, n: N, spent, last }).from(orders).where(sql`${orders.userId} is null`).groupBy(orders.phone),
  ]);
  const all: CustomerRow[] = [
    ...reg.map((r) => ({ key: r.id, name: r.name, phone: r.phone ?? "", email: r.email ?? "", registered: true, orders: Number(r.n), spent: Number(r.spent), last: r.last ? Number(r.last) : r.at })),
    ...guests.map((g) => ({ key: `guest-${g.phone}`, name: g.name, phone: g.phone, email: g.email, registered: false, orders: Number(g.n), spent: Number(g.spent), last: Number(g.last) })),
  ];
  const t = normalizeArabic(q);
  return all.filter((c) => !t || normalizeArabic(`${c.name} ${c.phone} ${c.email}`).includes(t)).sort((a, b) => (b.last ?? 0) - (a.last ?? 0));
}
export async function customerDetail(key: string) {
  const guest = key.startsWith("guest-") ? key.slice(6) : null;
  const list = await db.select().from(orders).where(guest ? and(eq(orders.phone, guest), sql`${orders.userId} is null`) : eq(orders.userId, key)).orderBy(desc(orders.createdAt));
  if (guest) return list.length ? { name: list[0].customerName, phone: guest, email: list[0].email, registered: false, since: list[list.length - 1].createdAt, orders: list } : null;
  const [u] = await db.select().from(users).where(and(eq(users.id, key), ne(users.role, "admin")));
  return u ? { name: u.name, phone: u.phone ?? "", email: u.email ?? "", registered: true, since: u.createdAt, orders: list } : null;
}
