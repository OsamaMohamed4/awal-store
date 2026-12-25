import { z } from "zod";
import { GOVERNORATES, normalizeEgyptPhone } from "./egypt";
import { ORDER_STATUSES } from "@/db/schema";

const str = (label: string, min: number, max: number) =>
  z.string({ error: `اكتب ${label}` }).trim().min(min, min > 1 ? `${label} قصير، اكتب ${min} حروف على الأقل` : `اكتب ${label}`).max(max, `${label} أطول من ${max} حرف`);
const optional = (max: number) => z.string().trim().max(max, `النص أطول من ${max} حرف`).optional().default("");

export const phone = z.string({ error: "اكتب رقم الموبايل" }).transform((v, ctx) => {
  const p = normalizeEgyptPhone(v);
  if (!p) { ctx.addIssue({ code: "custom", message: "اكتب رقم موبايل مصري من 11 رقم يبدأ بـ 010 أو 011 أو 012 أو 015" }); return z.NEVER; }
  return p;
});
const optionalPhone = z.string().optional().default("").transform((v, ctx) => {
  if (!v.trim()) return "";
  const p = normalizeEgyptPhone(v);
  if (!p) { ctx.addIssue({ code: "custom", message: "رقم الموبايل ده مش صحيح" }); return z.NEVER; }
  return p;
});
const email = z.string().trim().toLowerCase().pipe(z.email("اكتب بريد إلكتروني صحيح"));
const optionalEmail = z.union([z.literal(""), email]).optional().default("");
const password = z.string({ error: "اكتب كلمة السر" }).min(8, "كلمة السر لازم تكون 8 حروف أو أكتر").max(128, "كلمة السر طويلة جدًا");

export const registerSchema = z.object({ name: str("الاسم", 2, 80), phone, email: optionalEmail, password });
export const loginSchema = z.object({ login: str("الموبايل أو البريد", 1, 120), password: z.string({ error: "اكتب كلمة السر" }).min(1, "اكتب كلمة السر").max(128) });
export const profileSchema = z.object({ name: str("الاسم", 2, 80), phone, email: optionalEmail });
export const passwordChangeSchema = z.object({ current: z.string().min(1, "اكتب كلمة السر الحالية").max(128), next: password });

export const cartAddSchema = z.object({ variantId: z.string().min(1).max(64), qty: z.number().int().min(1).max(50).default(1) });
export const cartQtySchema = z.object({ qty: z.number().int().min(0).max(50) });
export const wishlistSchema = z.object({ productId: z.string().min(1).max(64), saved: z.boolean() });

export const checkoutSchema = z.object({
  name: str("الاسم", 2, 80), phone, altPhone: optionalPhone, email: optionalEmail,
  governorate: z.enum(GOVERNORATES, { error: "اختار المحافظة" }),
  city: str("المدينة أو الحي", 2, 80), address: str("العنوان بالتفصيل", 6, 300), landmark: optional(120), notes: optional(500),
  paymentMethod: z.string().min(1).max(32),
  expectedTotal: z.number().int().min(0),
  idempotencyKey: z.string().min(16).max(64),
});
export const trackSchema = z.object({ number: z.string().trim().toUpperCase().min(4, "اكتب رقم الطلب").max(30), phone });

const slug = z.string().trim().toLowerCase().max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "الرابط بيقبل حروف إنجليزي صغيرة وأرقام وشرطة بس").or(z.literal("")).optional().default("");
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "اللون لازم يكون بصيغة ‎#RRGGBB");
const price = (label: string) => z.number({ error: `اكتب ${label}` }).int().min(50, `${label} لازم يكون نص جنيه على الأقل`).max(100_000_000, `${label} كبير جدًا`);
const percent = z.number({ error: "اكتب نسبة الخصم" }).int("النسبة لازم تكون رقم صحيح");
const imageUrl = z.string().max(300).regex(/^\/(catalog|media|brand)\/[\w./-]+$/, "رابط الصورة غير صحيح").refine((u) => !u.includes(".."), "رابط الصورة غير صحيح");

export const productSchema = z.object({
  name: str("اسم المنتج", 2, 120), nameEn: optional(120), slug, description: optional(4000),
  categoryId: z.string({ error: "اختار التصنيف" }).min(1, "اختار التصنيف").max(64),
  basePrice: price("السعر"), discountPercent: percent.min(0, "الخصم مايقلش عن 0").max(90, "أقصى خصم 90%").default(0),
  status: z.enum(["published", "draft", "unavailable"]), featured: z.boolean().default(false), unit: optional(60),
  specs: z.array(z.object({ label: str("اسم المواصفة", 1, 60), value: str("قيمة المواصفة", 1, 300) })).max(40).default([]),
  images: z.array(z.object({ url: imageUrl, color: z.string().trim().max(40).nullable().default(null) })).max(12, "أقصى عدد 12 صورة").default([]),
  variants: z.array(z.object({
    id: z.string().max(64).optional(), sku: z.string().trim().max(60).optional().default(""),
    color: optional(40), colorHex: z.union([z.literal(""), color]).optional().default(""), size: optional(40),
    price: price("سعر الاختيار").nullable().default(null),
    stock: z.number({ error: "اكتب الكمية" }).int().min(0, "الكمية مايصحش تكون أقل من صفر").max(1_000_000),
  })).min(1, "لازم يكون في اختيار واحد على الأقل بكمية").max(80),
}).superRefine((p, ctx) => {
  const seen = new Set<string>();
  p.variants.forEach((v, i) => {
    const k = `${v.color}|${v.size}`;
    if (seen.has(k)) ctx.addIssue({ code: "custom", path: ["variants", i, "size"], message: "اللون والمقاس دول مكررين" });
    seen.add(k);
  });
  if (p.status === "published" && !p.images.length) ctx.addIssue({ code: "custom", path: ["images"], message: "ارفع صورة واحدة على الأقل قبل النشر" });
});
export const productPatchSchema = z.object({
  status: z.enum(["published", "draft", "unavailable"]).optional(), featured: z.boolean().optional(),
  basePrice: price("السعر").optional(), discountPercent: percent.min(0).max(90, "أقصى خصم 90%").optional(),
}).refine((v) => Object.keys(v).length > 0, "مفيش حاجة اتغيرت");

export const categorySchema = z.object({
  name: str("اسم القسم", 2, 60), nameEn: optional(60), slug, description: optional(400), parentId: z.string().max(64).nullable().default(null),
  image: imageUrl.nullable().default(null), color: color.default("#E9ECF5"), sort: z.number().int().min(0).max(9999).default(0), active: z.boolean().default(true),
});

const dateInput = z.string({ error: "اختار التاريخ" }).regex(/^\d{4}-\d{2}-\d{2}$/, "اختار التاريخ");
export const campaignSchema = z.object({
  name: str("اسم الحملة", 2, 80), slug, headline: optional(120), description: optional(400), color: color.default("#7FE0C3"),
  startDate: dateInput, endDate: dateInput, state: z.enum(["draft", "published", "paused"]),
  items: z.array(z.object({ productId: z.string().min(1).max(64), discountPercent: percent.min(1, "أقل خصم 1%").max(90, "أقصى خصم 90%") })).max(500).default([]),
}).superRefine((c, ctx) => {
  if (c.endDate < c.startDate) ctx.addIssue({ code: "custom", path: ["endDate"], message: "تاريخ النهاية لازم يكون بعد البداية" });
  if (c.state === "published" && !c.items.length) ctx.addIssue({ code: "custom", path: ["items"], message: "ضيف منتج واحد على الأقل قبل نشر الحملة" });
  if (new Set(c.items.map((i) => i.productId)).size !== c.items.length) ctx.addIssue({ code: "custom", path: ["items"], message: "في منتج مكرر في الحملة" });
});
export const campaignStateSchema = z.object({ state: z.enum(["draft", "published", "paused"]) });

export const orderStatusSchema = z.object({ status: z.enum(ORDER_STATUSES), note: optional(300) });

const link = z.union([z.literal(""), z.url({ protocol: /^https?$/, error: "الرابط لازم يبدأ بـ https://" })]).optional().default("");
export const storeSettingsSchema = z.object({
  storeName: str("اسم المتجر", 2, 60), demoMode: z.boolean(), phone: optionalPhone, whatsapp: optionalPhone, email: optionalEmail, address: optional(200),
  hours: optional(120), facebook: link, instagram: link, tiktok: link, freeShippingOver: z.number().int().min(0).max(100_000_000),
});
export const shippingSchema = z.object({ rates: z.array(z.object({ governorate: z.enum(GOVERNORATES), fee: z.number().int().min(0, "المصاريف مايصحش تكون بالسالب").max(10_000_000), active: z.boolean() })).min(1).max(27) });
export const pageSchema = z.object({ title: str("العنوان", 2, 120), body: str("المحتوى", 10, 20000) });
