/** مصدر الحقيقة الوحيد لحساب السعر بعد الخصم. نفس المعادلة مكتوبة SQL في server/catalog.ts للترتيب والفلترة. */
export const ROUND_SMALL = 50, ROUND_BIG = 100, BIG_FROM = 10_000; // نص جنيه للأسعار تحت 100 جنيه، وجنيه كامل لأكتر من كده

export function discounted(price: number, percent: number) {
  if (percent <= 0) return price;
  const raw = (price * (100 - percent)) / 100, step = raw >= BIG_FROM ? ROUND_BIG : ROUND_SMALL;
  return Math.round(raw / step) * step;
}

/** الخصمين مش بيتجمعوا: العميل بياخد الأعلى فيهم. */
export const bestDiscount = (productPercent: number, campaignPercent: number) => Math.max(productPercent, campaignPercent, 0);

export type CampaignStatus = "draft" | "paused" | "scheduled" | "active" | "ended";
export function campaignStatus(c: { state: "draft" | "published" | "paused"; startsAt: number; endsAt: number }, now = Date.now()): CampaignStatus {
  if (c.state === "draft") return "draft";
  if (now > c.endsAt) return "ended";
  if (c.state === "paused") return "paused";
  return now < c.startsAt ? "scheduled" : "active";
}

export const FREE_SHIPPING = 0;
export function shippingFor(subtotal: number, fee: number, freeOver: number) {
  return freeOver > 0 && subtotal >= freeOver ? FREE_SHIPPING : fee;
}

export const CAMPAIGN_LABEL: Record<CampaignStatus, string> = { active: "شغالة", scheduled: "مجدولة", draft: "مسودة", paused: "موقوفة", ended: "خلصت" };
