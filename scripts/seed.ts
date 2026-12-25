import "./env";
import { randomInt } from "node:crypto";
import { existsSync } from "node:fs";
import { eq, sql } from "drizzle-orm";
import { campaignItems, campaigns, categories, db, pages, products, settings, shippingRates, users } from "../src/db";
import { isProduction } from "../src/lib/config";
import { addMonths, cairoParts, daysInMonth, endOfDay, startOfDay } from "../src/lib/dates";
import { GOVERNORATES } from "../src/lib/egypt";
import { MONTHS } from "../src/lib/format";
import { productSchema } from "../src/lib/validation";
import { saveProduct } from "../src/server/admin";
import { hashPassword } from "../src/server/crypto";
import { DEFAULT_SETTINGS, getFlag, saveSettings, setFlag } from "../src/server/settings";
import { CATEGORIES, PRODUCTS, type SeedCat } from "./catalog-data";
import { PAGES } from "./pages-data";

const DEFAULT_PASSWORD = "Awel-Demo-2026";
const MONTH_COLOR = ["#8FD3FF", "#FFA3B8", "#B7E36A", "#C4B1FF", "#FF9F7F", "#FFD23F", "#A5E8E8", "#FFC46B", "#B7E36A", "#FF9F7F", "#8FD3FF", "#7FE0C3"];
const HEADLINE = ["ابدأ السنة بخصومات على كل الأقسام", "خصومات فبراير على اللبس والإكسسوارات والبيت", "عروض الربيع نزلت", "تجهيزات أبريل بسعر أقل", "عروض مايو قبل الصيف", "الصيف بدأ، والأسعار نزلت", "خصومات الصيف مكملة", "آخر عروض الصيف", "الرجوع للمدارس بخصم", "عروض الخريف", "خصومات نوفمبر على الأجهزة واللبس", "قفل السنة على خصومات في كل الأقسام"];

/** كلمة سر عشوائية سهلة القراية، من غير حروف متشابهة */
const randomPassword = () => Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[randomInt(31)]).join("")).join("-");
const show = (email: string, password: string) => console.log(["", "=".repeat(56), "  ADMIN LOGIN  /admin", `  email:    ${email}`, `  password: ${password}`, "  غيرها من الإعدادات بعد أول دخول", "=".repeat(56), ""].join("\n"));

/** لو نسيت كلمة السر: ضيف RESET_ADMIN_PASSWORD=1 وشغل المتجر، خد الجديدة من السجل، وبعدين امسح المتغير */
async function resetAdmin() {
  const [admin] = await db.select().from(users).where(eq(users.role, "admin"));
  if (!admin) return;
  const password = randomPassword();
  await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, admin.id));
  await setFlag("defaultAdminPassword", true);
  show(admin.email ?? "", password);
}

async function main() {
  // لو التجهيز وقف في النص المرة اللي فاتت، ابدأ من نضيف بدل ما يفضل الكتالوج ناقص
  if (await getFlag("seeding")) for (const t of [campaigns, products, pages, shippingRates, users]) await db.delete(t);
  if (await getFlag("seeding")) { await db.update(categories).set({ parentId: null }); await db.delete(categories); await db.delete(settings); }
  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(categories);
  if (Number(n) > 0) { console.log("- البيانات موجودة، مفيش حاجة اتغيرت"); if (process.env.RESET_ADMIN_PASSWORD === "1") await resetAdmin(); return; }
  await setFlag("seeding", true);

  const email = (process.env.ADMIN_EMAIL || "admin@awel.local").toLowerCase(), given = process.env.ADMIN_PASSWORD;
  // النسخة المنشورة مابتشتغلش أبدًا بكلمة السر التجريبية المكتوبة في README
  const generated = isProduction && (!given || given === DEFAULT_PASSWORD), password = generated ? randomPassword() : given || DEFAULT_PASSWORD;
  if (password.length < 8) throw new Error("ADMIN_PASSWORD لازم يكون 8 حروف أو أكتر");
  if (!(await db.select().from(users).where(eq(users.email, email))).length) await db.insert(users).values({ name: process.env.ADMIN_NAME || "مدير المتجر", email, passwordHash: await hashPassword(password), role: "admin" });
  await setFlag("defaultAdminPassword", generated || password === DEFAULT_PASSWORD);
  await saveSettings(DEFAULT_SETTINGS);
  await db.insert(pages).values(PAGES.map((p, sort) => ({ ...p, sort })));
  // أرقام مبدئية للتجربة، بتتعدل من الإعدادات
  const near = new Set(["القاهرة", "الجيزة", "القليوبية"]), far = new Set(["البحر الأحمر", "الوادي الجديد", "مطروح", "شمال سيناء", "جنوب سيناء", "أسوان", "الأقصر", "قنا", "سوهاج"]);
  await db.insert(shippingRates).values(GOVERNORATES.map((governorate, sort) => ({ governorate, sort, fee: near.has(governorate) ? 6000 : far.has(governorate) ? 11000 : 8000 })));

  const catId = new Map<string, string>();
  const addCats = async (list: SeedCat[], parentId: string | null, color = "#E9ECF5") => {
    for (const [sort, c] of list.entries()) {
      const [row] = await db.insert(categories).values({ slug: c.slug, name: c.name, nameEn: c.en, description: c.description ?? "", color: c.color ?? color, image: c.image ?? null, parentId, sort }).returning();
      catId.set(c.slug, row.id);
      if (c.children) await addCats(c.children, row.id, c.color ?? color);
    }
  };
  await addCats(CATEGORIES, null);

  const now = Date.now(), ids: { id: string; deal?: number; dept: string }[] = [], order = [...PRODUCTS].sort((a, b) => (a.slug.length * 7 + a.price) % 97 - (b.slug.length * 7 + b.price) % 97);
  for (const [i, p] of order.entries()) {
    const images = p.imgs.map((x) => (Array.isArray(x) ? { url: `/catalog/${x[0]}.webp`, color: x[1] } : { url: `/catalog/${x}.webp`, color: null })).filter((im) => existsSync(`public${im.url}`));
    const input = productSchema.parse({
      name: p.name, nameEn: p.slug.replace(/-/g, " "), slug: p.slug, description: p.desc, categoryId: catId.get(p.cat), basePrice: Math.round(p.price * 100), discountPercent: p.off ?? 0, status: p.status ?? "published", featured: !!p.featured, unit: p.unit ?? "",
      specs: (p.specs ?? []).map(([label, value]) => ({ label, value })), images,
      variants: p.v.map((v, k) => ({ sku: `${p.slug.split("-").map((w) => w.slice(0, 3)).join("").toUpperCase()}-${k + 1}`, color: v.color ?? "", colorHex: v.color ? v.hex : "", size: v.size ?? "", price: v.price ? Math.round(v.price * 100) : null, stock: v.stock })),
    });
    const { id } = await saveProduct(input);
    await db.update(products).set({ isDemo: true, createdAt: now - (order.length - i) * 5 * 3600_000 }).where(eq(products.id, id));
    ids.push({ id, deal: p.deal, dept: CATEGORIES.find((d) => JSON.stringify(d).includes(`"${p.cat}"`))!.slug });
  }

  // الحملات بتتحسب من تاريخ التشغيل: الشهر اللي فات (خلصت)، الحالي (شغالة)، والجاي (مجدولة)
  const t = cairoParts(now), deals = ids.filter((x) => x.deal);
  // ترتيب بالتبادل بين الأقسام عشان أول صف في الرئيسية يبين الأربعة
  const lanes = CATEGORIES.map((c) => deals.filter((d) => d.dept === c.slug).sort((a, b) => b.deal! - a.deal!)), mixed: typeof deals = [];
  while (lanes.some((l) => l.length)) for (const l of lanes) { const x = l.shift(); if (x) mixed.push(x); }
  for (const [off, pick, pct] of [[-1, mixed.filter((_, i) => i % 3 === 0), (d: number) => Math.max(10, d - 5)], [0, mixed, (d: number) => d], [1, mixed.filter((_, i) => i % 3 !== 1).reverse(), (d: number) => Math.min(50, d + 5)]] as const) {
    const m = addMonths(t.year, t.month, off);
    const [c] = await db.insert(campaigns).values({
      slug: `offers-${m.year}-${String(m.month).padStart(2, "0")}`, name: `عروض ${MONTHS[m.month - 1]}`, headline: HEADLINE[m.month - 1], color: MONTH_COLOR[m.month - 1], state: "published",
      startsAt: startOfDay(m.year, m.month, 1), endsAt: endOfDay(m.year, m.month, daysInMonth(m.year, m.month)),
    }).returning();
    await db.insert(campaignItems).values(pick.map((x, sort) => ({ campaignId: c.id, productId: x.id, discountPercent: pct(x.deal!), sort })));
  }
  console.log(`- اتضاف ${ids.length} منتج تجريبي و${catId.size} قسم وتصنيف و3 حملات`);
  await setFlag("seeding", false);
  if (generated) show(email, password); else console.log(`- حساب الإدارة: ${email}`);
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
