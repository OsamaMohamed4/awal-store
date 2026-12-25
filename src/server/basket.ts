import { cache } from "react";
import { cookies } from "next/headers";
import { and, asc, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { baskets, cartItems, categories, db, productImages, products, variants, wishlistItems, type DbOrTx } from "@/db";
import { bestDiscount, discounted, shippingFor } from "@/lib/pricing";
import { cookieOptions, getUser } from "./auth";
import { activeCampaignMap, getCards } from "./catalog";
import { randomToken, sha256 } from "./crypto";
import { AppError } from "./http";
import { getSettings } from "./settings";

const COOKIE = "awel_basket", TTL = 60 * 86400_000;
export const MAX_QTY = 20;

const findBasket = cache(async () => {
  const user = await getUser();
  if (user) return (await db.select().from(baskets).where(eq(baskets.userId, user.id)))[0] ?? null;
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? (await db.select().from(baskets).where(eq(baskets.guestHash, sha256(token))))[0] ?? null : null;
});

/** يرجع سلة العميل أو يعمل واحدة جديدة (بيتنادى من API بس لأنه بيكتب cookie) */
export async function ensureBasket() {
  const existing = await findBasket();
  if (existing) return existing.id;
  const user = await getUser();
  if (user) {
    const [b] = await db.insert(baskets).values({ userId: user.id }).onConflictDoUpdate({ target: baskets.userId, set: { updatedAt: Date.now() } }).returning();
    return b.id;
  }
  const token = randomToken();
  const [b] = await db.insert(baskets).values({ guestHash: sha256(token) }).returning();
  (await cookies()).set(COOKIE, token, cookieOptions(TTL));
  return b.id;
}

/** بعد تسجيل الدخول: ضم سلة ومفضلة الزائر لحسابه */
export async function mergeGuestBasket(userId: string) {
  const jar = await cookies(), token = jar.get(COOKIE)?.value;
  if (!token) return;
  await db.transaction(async (tx) => {
    const [guest] = await tx.select().from(baskets).where(eq(baskets.guestHash, sha256(token)));
    if (!guest) return;
    const [mine] = await tx.insert(baskets).values({ userId }).onConflictDoUpdate({ target: baskets.userId, set: { updatedAt: Date.now() } }).returning();
    for (const it of await tx.select().from(cartItems).where(eq(cartItems.basketId, guest.id)))
      await tx.insert(cartItems).values({ basketId: mine.id, variantId: it.variantId, qty: it.qty })
        .onConflictDoUpdate({ target: [cartItems.basketId, cartItems.variantId], set: { qty: sql`min(${MAX_QTY}, ${cartItems.qty} + ${it.qty})` } });
    for (const w of await tx.select().from(wishlistItems).where(eq(wishlistItems.basketId, guest.id)))
      await tx.insert(wishlistItems).values({ basketId: mine.id, productId: w.productId }).onConflictDoNothing();
    await tx.delete(baskets).where(eq(baskets.id, guest.id));
  });
  jar.delete(COOKIE);
}

export type CartLine = {
  id: string; variantId: string; productId: string; slug: string; name: string; options: string; sku: string; unit: string; image: string | null;
  qty: number; stock: number; available: boolean; price: number; listPrice: number; percent: number; campaignName: string | null; category: string;
};
export type Cart = { lines: CartLine[]; count: number; subtotal: number; listTotal: number; savings: number; hasIssues: boolean; freeShippingOver: number };

/** الأسعار بتتحسب من الداتابيز كل مرة. السلة مابتخزنش أي سعر. */
export async function loadLines(basketId: string, tx: DbOrTx = db): Promise<CartLine[]> {
  const rows = await tx.select({ item: cartItems, v: variants, p: products, category: categories.name }).from(cartItems)
    .innerJoin(variants, eq(variants.id, cartItems.variantId)).innerJoin(products, eq(products.id, variants.productId)).innerJoin(categories, eq(categories.id, products.categoryId))
    .where(eq(cartItems.basketId, basketId)).orderBy(asc(cartItems.createdAt));
  const ids = [...new Set(rows.map((r) => r.p.id))];
  const [camps, imgs] = await Promise.all([activeCampaignMap(ids, tx), ids.length ? tx.select().from(productImages).where(inArray(productImages.productId, ids)).orderBy(asc(productImages.sort)) : []]);
  return rows.map(({ item, v, p, category }) => {
    const c = camps.get(p.id), percent = bestDiscount(p.discountPercent, c?.percent ?? 0), listPrice = v.price ?? p.basePrice, mine = imgs.filter((i) => i.productId === p.id);
    return {
      id: item.id, variantId: v.id, productId: p.id, slug: p.slug, name: p.name, unit: p.unit, sku: v.sku, category, qty: item.qty, stock: v.stock,
      options: [v.color, v.size].filter(Boolean).join("، "), image: (mine.find((i) => v.color && i.color === v.color) ?? mine[0])?.url ?? null,
      available: p.status === "published" && v.stock >= item.qty, listPrice, price: discounted(listPrice, percent), percent,
      campaignName: c && c.percent >= p.discountPercent ? c.name : null,
    };
  });
}
export function totals(lines: CartLine[]) {
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0), listTotal = lines.reduce((s, l) => s + l.listPrice * l.qty, 0);
  return { subtotal, listTotal, savings: listTotal - subtotal };
}
export async function getCart(basketId?: string): Promise<Cart> {
  const id = basketId ?? (await findBasket())?.id;
  const [lines, s] = await Promise.all([id ? loadLines(id) : [], getSettings()]);
  return { lines, count: lines.reduce((n, l) => n + l.qty, 0), ...totals(lines), hasIssues: lines.some((l) => !l.available), freeShippingOver: s.freeShippingOver };
}
export const currentBasketId = async () => (await findBasket())?.id ?? null;

export async function addToCart(variantId: string, qty: number) {
  const [row] = await db.select({ stock: variants.stock, status: products.status }).from(variants).innerJoin(products, eq(products.id, variants.productId)).where(eq(variants.id, variantId));
  if (!row || row.status !== "published") throw new AppError("المنتج ده مش متاح دلوقتي", 409);
  if (row.stock < 1) throw new AppError("الكمية خلصت من الاختيار ده", 409);
  const basketId = await ensureBasket(), max = Math.min(row.stock, MAX_QTY);
  const [cur] = await db.select().from(cartItems).where(and(eq(cartItems.basketId, basketId), eq(cartItems.variantId, variantId)));
  if ((cur?.qty ?? 0) >= max) throw new AppError(max < MAX_QTY ? `المتاح ${max} قطعة بس، وكلهم في سلتك` : `أقصى كمية للمنتج الواحد ${MAX_QTY} قطعة`, 409);
  const next = Math.min(max, (cur?.qty ?? 0) + qty);
  await db.insert(cartItems).values({ basketId, variantId, qty: next }).onConflictDoUpdate({ target: [cartItems.basketId, cartItems.variantId], set: { qty: next } });
  return getCart(basketId);
}
export async function setQty(itemId: string, qty: number) {
  const basketId = await currentBasketId();
  const [row] = basketId ? await db.select({ stock: variants.stock }).from(cartItems).innerJoin(variants, eq(variants.id, cartItems.variantId)).where(and(eq(cartItems.id, itemId), eq(cartItems.basketId, basketId))) : [];
  if (!row || !basketId) throw new AppError("المنتج ده مش في سلتك", 404);
  if (qty === 0) await db.delete(cartItems).where(eq(cartItems.id, itemId));
  else {
    const max = Math.min(row.stock, MAX_QTY);
    if (qty > max) throw new AppError(max < 1 ? "الكمية خلصت من الاختيار ده" : `أقصى كمية متاحة ${max}`, 409);
    await db.update(cartItems).set({ qty }).where(eq(cartItems.id, itemId));
  }
  return getCart(basketId);
}

export async function wishlistIds() {
  const id = await currentBasketId();
  return id ? (await db.select({ id: wishlistItems.productId }).from(wishlistItems).where(eq(wishlistItems.basketId, id)).orderBy(desc(wishlistItems.createdAt))).map((r) => r.id) : [];
}
export async function getWishlist() { return (await getCards(await wishlistIds())).filter((c) => c.status !== "draft"); }
export async function setWishlist(productId: string, saved: boolean) {
  const [p] = await db.select({ id: products.id }).from(products).where(and(eq(products.id, productId), ne(products.status, "draft")));
  if (!p) throw new AppError("المنتج مش موجود", 404);
  const basketId = await ensureBasket();
  if (saved) await db.insert(wishlistItems).values({ basketId, productId }).onConflictDoNothing();
  else await db.delete(wishlistItems).where(and(eq(wishlistItems.basketId, basketId), eq(wishlistItems.productId, productId)));
  const rows = await db.select({ id: wishlistItems.productId }).from(wishlistItems).where(eq(wishlistItems.basketId, basketId));
  return rows.map((r) => r.id);
}
export { shippingFor };
