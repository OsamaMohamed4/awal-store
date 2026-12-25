import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import type { z } from "zod";
import { cartItems, db, orderEvents, orderItems, orders, products, shippingRates, variants, type DbOrTx, type OrderStatus } from "@/db";
import { formatPrice } from "@/lib/format";
import { NEXT_STATUS, STATUS_LABEL } from "@/lib/order-status";
import { shippingFor } from "@/lib/pricing";
import type { checkoutSchema } from "@/lib/validation";
import { cairoParts } from "@/lib/dates";
import { currentBasketId, loadLines, totals } from "./basket";
import { orderCode, randomToken, safeEqual } from "./crypto";
import { AppError } from "./http";
import { enabledPayments } from "./payments";
import { getSettings } from "./settings";

export type Order = typeof orders.$inferSelect;

export async function placeOrder(input: z.output<typeof checkoutSchema>, userId: string | null) {
  const [dup] = await db.select().from(orders).where(eq(orders.idempotencyKey, input.idempotencyKey));
  if (dup) return { order: dup, redirectUrl: undefined };
  const method = enabledPayments().find((m) => m.id === input.paymentMethod);
  if (!method) throw new AppError("طريقة الدفع دي مش متاحة", 422, { paymentMethod: "اختار طريقة دفع متاحة" });
  const basketId = await currentBasketId();
  if (!basketId) throw new AppError("سلتك فاضية", 409);
  const store = await getSettings();

  const order = await db.transaction(async (tx) => {
    const lines = await loadLines(basketId, tx);
    if (!lines.length) throw new AppError("سلتك فاضية", 409);
    const bad = lines.find((l) => !l.available);
    if (bad) throw new AppError(`"${bad.name}" مابقاش متاح بالكمية دي. عدل السلة وكمل.`, 409, undefined, "cart_changed");
    const [rate] = await tx.select().from(shippingRates).where(eq(shippingRates.governorate, input.governorate));
    if (!rate?.active) throw new AppError("مش بنوصل للمحافظة دي حاليًا", 422, { governorate: "مش بنوصل للمحافظة دي حاليًا" });
    const { subtotal, savings } = totals(lines), shippingFee = shippingFor(subtotal, rate.fee, store.freeShippingOver), total = subtotal + shippingFee;
    // العميل لازم يوافق على نفس الرقم اللي هيدفعه: لو عرض خلص وهو بيكتب بياناته نوقف ونوريه السعر الجديد
    if (total !== input.expectedTotal) throw new AppError(`الإجمالي اتغير وبقى ${formatPrice(total)}. راجعه وأكد الطلب تاني.`, 409, undefined, "total_changed");
    for (const l of lines) {
      const done = await tx.update(variants).set({ stock: sql`${variants.stock} - ${l.qty}` }).where(and(eq(variants.id, l.variantId), gte(variants.stock, l.qty))).returning({ id: variants.id });
      if (!done.length) throw new AppError(`الكمية خلصت من "${l.name}"`, 409, undefined, "cart_changed");
    }
    const d = cairoParts(Date.now());
    const [o] = await tx.insert(orders).values({
      number: `A${String(d.year).slice(2)}${String(d.month).padStart(2, "0")}-${orderCode()}`, viewKey: randomToken(18), idempotencyKey: input.idempotencyKey, userId,
      customerName: input.name, phone: input.phone, altPhone: input.altPhone, email: input.email, governorate: input.governorate, city: input.city, address: input.address,
      landmark: input.landmark, notes: input.notes, subtotal, savings, shippingFee, total, paymentMethod: method.id, isDemo: store.demoMode,
    }).returning();
    await tx.insert(orderItems).values(lines.map((l) => ({
      orderId: o.id, productId: l.productId, variantId: l.variantId, name: l.name, options: l.options, sku: l.sku, image: l.image, unitPrice: l.price, listPrice: l.listPrice, qty: l.qty, campaignName: l.campaignName,
    })));
    await tx.insert(orderEvents).values({ orderId: o.id, status: "pending" });
    await tx.delete(cartItems).where(eq(cartItems.basketId, basketId));
    return o;
  });
  const { redirectUrl } = await method.start(order);
  return { order, redirectUrl };
}

export async function getOrder(number: string) {
  const [o] = await db.select().from(orders).where(eq(orders.number, number.toUpperCase()));
  if (!o) return null;
  const [items, events] = await Promise.all([
    db.select({ item: orderItems, slug: products.slug }).from(orderItems).leftJoin(products, eq(products.id, orderItems.productId)).where(eq(orderItems.orderId, o.id)),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, o.id)).orderBy(asc(orderEvents.createdAt)),
  ]);
  return { ...o, items: items.map((i) => ({ ...i.item, slug: i.slug })), events };
}
export const canView = (o: Order, user: { id: string; role: string } | null, key?: string) =>
  user?.role === "admin" || (!!user && o.userId === user.id) || (!!key && safeEqual(key, o.viewKey));

async function restock(tx: DbOrTx, orderId: string) {
  for (const it of await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId)))
    if (it.variantId) await tx.update(variants).set({ stock: sql`${variants.stock} + ${it.qty}` }).where(eq(variants.id, it.variantId));
}
export async function changeStatus(orderId: string, to: OrderStatus, note = "", allowedFrom?: OrderStatus[]) {
  return db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, orderId));
    if (!o) throw new AppError("الطلب مش موجود", 404);
    if (allowedFrom && !allowedFrom.includes(o.status)) throw new AppError("الطلب اتأكد خلاص ومش هينفع يتلغى من هنا. كلمنا ونساعدك.", 409);
    if (!NEXT_STATUS[o.status].includes(to)) throw new AppError(`مش هينفع الطلب ينتقل من "${STATUS_LABEL[o.status]}" لـ "${STATUS_LABEL[to]}"`, 409);
    if (to === "cancelled") await restock(tx, o.id);
    const [next] = await tx.update(orders).set({ status: to, ...(to === "delivered" && o.paymentMethod === "cod" ? { paymentStatus: "paid" as const } : {}) }).where(and(eq(orders.id, orderId), eq(orders.status, o.status))).returning();
    if (!next) throw new AppError("الطلب اتغير من مكان تاني. حدث الصفحة.", 409);
    await tx.insert(orderEvents).values({ orderId, status: to, note });
    return next;
  });
}
export const userOrders = (userId: string) => db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));

/** نص رسالة التأكيد بالعربي (بيتعرض للعميل وبيتبعت من لوحة الإدارة على واتساب) */
export function orderMessage(o: Order, storeName: string, items: { name: string; qty: number }[]) {
  return [
    `أهلًا ${o.customerName.split(" ")[0]}،`, `استلمنا طلبك رقم ${o.number} من ${storeName}.`, "",
    ...items.map((i) => `- ${i.name} × ${i.qty}`), "",
    `الإجمالي: ${formatPrice(o.total)} (${o.paymentMethod === "cod" ? "الدفع عند الاستلام" : "دفع إلكتروني"})`, `العنوان: ${o.address}، ${o.city}، ${o.governorate}`,
    ...(o.isDemo ? ["", "ملحوظة: المتجر في مرحلة التجربة والطلب ده مش هيتشحن."] : []),
  ].join("\n");
}
