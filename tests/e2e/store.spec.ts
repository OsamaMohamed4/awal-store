import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const ADMIN = { login: "admin@awel.local", password: "Awel-Demo-2026" };
const total = (s: string) => Number(s.replace(/[^\d.]/g, ""));
async function adminLogin(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("الموبايل أو البريد").fill(ADMIN.login);
  await page.getByLabel("كلمة السر").fill(ADMIN.password);
  await page.getByRole("button", { name: "دخول" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
async function fillCheckout(page: Page, name = "منى أحمد", phone = "01012345678") {
  await page.getByLabel("الاسم بالكامل").fill(name);
  await page.getByLabel("رقم الموبايل").fill(phone);
  await page.getByLabel("المحافظة").selectOption("الجيزة");
  await page.getByLabel("المدينة أو الحي").fill("الدقي");
  await page.getByLabel("العنوان بالتفصيل").fill("12 شارع التحرير، الدور 3، شقة 7");
}
/** صورة PNG حقيقية صغيرة متولدة في الذاكرة لاختبار الرفع */
function png(size = 64) {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4), e = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]); l.writeUInt32BE(d.length); e.writeUInt32BE(crc(td)); return Buffer.concat([l, td, e]); };
  const h = Buffer.alloc(13); h.writeUInt32BE(size, 0); h.writeUInt32BE(size, 4); h[8] = 8; h[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(size * 3, 180)]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", h), chunk("IDAT", deflateSync(Buffer.concat(Array(size).fill(row)))), chunk("IEND", Buffer.alloc(0))]);
}

test.describe("المتجر", () => {
  test("كل الصفحات بتفتح من غير أخطاء ولا صور مكسورة", async ({ page }) => {
    test.setTimeout(240_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(`${page.url()} ${e.message}`));
    page.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && errors.push(`${page.url()} ${m.text()}`));
    page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
    const paths = ["/", "/products", "/products?page=2", "/deals", "/c/fashion", "/c/men", "/c/men-shoes", "/c/groceries", "/c/rice", "/c/electronics", "/c/phones", "/c/accessories", "/c/watches", "/search?q=قميص", "/p/running-sneaker", "/p/smartphone-67", "/p/egyptian-rice", "/wishlist", "/cart", "/login", "/register", "/track", "/pages/returns", "/pages/privacy", "/pages/terms"];
    for (const p of paths) {
      const res = await page.goto(p);
      expect(res?.status(), p).toBe(200);
      await expect(page.locator("h1").first(), p).toBeVisible();
      const broken = await page.evaluate(async () => {
        const imgs = [...document.images]; imgs.forEach((i) => (i.loading = "eager"));
        await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 15000); }))));
        return imgs.filter((i) => !i.naturalWidth).map((i) => i.currentSrc || i.src);
      });
      expect(broken, p).toEqual([]);
      for (const w of [360, 768, 1360]) { await page.setViewportSize({ width: w, height: 800 }); expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${p} @${w}`).toBeLessThanOrEqual(0); }
    }
    expect(errors).toEqual([]);
    expect((await page.goto("/p/not-a-product"))?.status()).toBe(404);
  });

  test("القايمة والتنقل بين الأقسام", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "الأقسام" }).getByRole("link", { name: "الأجهزة", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "الأجهزة" })).toBeVisible();
    await page.getByRole("navigation", { name: "تصنيفات" }).getByRole("link", { name: "السماعات" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "السماعات" })).toBeVisible();
    await page.getByRole("link", { name: "سماعات راس لاسلكية" }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("سماعات راس لاسلكية");
    await expect(page.getByRole("heading", { name: "منتجات مشابهة" })).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "افتح القائمة" }).click();
    const menu = page.getByRole("dialog", { name: "القائمة" });
    await menu.locator("summary", { hasText: "الملابس" }).click();
    await menu.getByRole("link", { name: "حريمي" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "حريمي" })).toBeVisible();
  });

  test("البحث: همزات مختلفة، اقتراحات، ومفيش نتيجة", async ({ page }) => {
    await page.goto("/");
    const box = page.getByRole("textbox", { name: "البحث في المتجر" });
    await box.fill("سماعات اذن");
    await expect(page.getByRole("search").locator("..").getByRole("link", { name: /سماعات أذن لاسلكية/ })).toBeVisible();
    await box.press("Enter");
    await expect(page).toHaveURL(/\/search/);
    await expect(page.locator("article").first()).toContainText("سماعات أذن");
    await page.goto("/search?q=زرافة");
    await expect(page.getByText('مالقيناش "زرافة"')).toBeVisible();
  });

  test("الفلترة والترتيب", async ({ page }) => {
    await page.goto("/c/electronics?sort=price-asc");
    const prices = async () => (await page.locator("article p > span.font-extrabold").allTextContents()).map(total);
    const p = await prices(); expect(p.length).toBeGreaterThan(10); expect(p).toEqual([...p].sort((a, b) => a - b));
    await page.getByRole("button", { name: "فلترة" }).click();
    await page.getByLabel("أعلى سعر").fill("1000"); await page.getByRole("button", { name: "طبق" }).click();
    await expect(page).toHaveURL(/max=1000/);
    await expect.poll(async () => Math.max(...(await prices()))).toBeLessThanOrEqual(1000);
    await page.goto("/c/fashion"); await page.getByRole("button", { name: "فلترة" }).click(); await page.getByRole("button", { name: "نبيتي" }).click();
    await expect(page.locator("article")).toHaveCount(1);
  });

  test("السلة: إضافة وتعديل وحذف، وطلب كامل كزائر، وتتبع وإلغاء", async ({ page }) => {
    await page.goto("/p/running-sneaker");
    await page.getByRole("button", { name: "أضف للسلة" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "اختار المقاس الأول" })).toBeVisible();
    await page.getByRole("button", { name: "أزرق", exact: true }).click();
    await page.locator("fieldset", { hasText: "المقاس" }).getByRole("button").and(page.locator(":enabled")).first().click();
    await page.getByRole("button", { name: "أضف للسلة" }).click();
    await expect(page.getByRole("status").getByText("اتضاف للسلة")).toBeVisible();
    await page.goto("/c/sugar");
    await page.locator("article").first().getByRole("button", { name: "أضف للسلة" }).click();
    await expect(page.getByRole("link", { name: /السلة/ }).first()).toContainText("2");
    await page.goto("/cart");
    await expect(page.getByRole("listitem").filter({ hasText: "سكر أبيض" })).toBeVisible();
    const sugar = page.getByRole("group", { name: "كمية سكر أبيض" });
    await sugar.getByRole("button", { name: "زود الكمية" }).click(); await expect(sugar.locator("output")).toHaveText("2");
    await sugar.getByRole("button", { name: "زود الكمية" }).click(); await expect(sugar.locator("output")).toHaveText("3");
    await sugar.getByRole("button", { name: "قلل الكمية" }).click(); await expect(sugar.locator("output")).toHaveText("2");
    await page.reload(); await expect(sugar.locator("output")).toHaveText("2");
    await page.getByRole("button", { name: "شيل كوتشي رياضي شبك من السلة" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: "كوتشي رياضي شبك" })).toHaveCount(0);
    await page.getByRole("link", { name: "كمل الطلب" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "إتمام الطلب" })).toBeVisible();
    await page.getByRole("button", { name: "أكد الطلب" }).click();
    await expect(page.getByText("اختار المحافظة", { exact: true }).last()).toBeVisible();
    await fillCheckout(page, "منى أحمد", "0101 234");
    await page.getByRole("button", { name: "أكد الطلب" }).click();
    await expect(page.getByText(/رقم موبايل مصري/).first()).toBeVisible();
    await fillCheckout(page);
    await expect(page.getByTestId("shipping")).toHaveText("60 ج.م");
    await page.getByRole("button", { name: "أكد الطلب" }).click();
    await expect(page.getByRole("heading", { name: "طلبك اتسجل يا منى" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("مش هيتشحن").first()).toBeVisible();
    const number = (await page.getByText(/^A\d{4}-[A-Z0-9]{6}$/).first().textContent())!;
    await page.goto(`/orders/${number}`); await expect(page.getByText("الصفحة دي مش موجودة")).toBeVisible(); // من غير المفتاح السري الطلب مقفول
    await page.goto("/cart"); await expect(page.getByText("سلتك فاضية")).toBeVisible();
    await page.goto("/track"); await page.getByLabel("رقم الطلب").fill(number); await page.getByLabel("رقم الموبايل اللي طلبت بيه").fill("01199999999"); await page.getByRole("button", { name: "تتبع الطلب" }).click();
    await expect(page.getByText(/مالقيناش طلب/)).toBeVisible();
    await page.getByLabel("رقم الموبايل اللي طلبت بيه").fill("٠١٠١٢٣٤٥٦٧٨"); await page.getByRole("button", { name: "تتبع الطلب" }).click();
    await expect(page.getByText("في انتظار التأكيد").first()).toBeVisible();
    page.once("dialog", (d) => d.accept()); await page.getByRole("button", { name: "إلغاء الطلب" }).click();
    await expect(page.getByText("الكميات رجعت للمخزون")).toBeVisible();
  });

  test("حساب جديد: السلة والمفضلة بتنتقل للحساب، والطلب بيظهر في طلباتي", async ({ page, context }) => {
    await page.goto("/c/pasta");
    await page.getByRole("button", { name: /احفظ مكرونة قلم في المفضلة/ }).click();
    await page.locator("article", { hasText: "مكرونة قلم" }).getByRole("button", { name: "أضف للسلة" }).click();
    await expect(page.getByRole("status").getByText("اتضاف للسلة")).toBeVisible();
    await page.goto("/register?next=/wishlist");
    await page.getByLabel("الاسم بالكامل").fill("كريم سامي"); await page.getByLabel("رقم الموبايل").fill("01234567890"); await page.getByLabel("كلمة السر").fill("secret-pass-1");
    await page.getByRole("button", { name: "اعمل الحساب" }).click();
    await expect(page).toHaveURL(/wishlist/); await expect(page.locator("article")).toContainText("مكرونة قلم");
    await page.goto("/checkout"); await expect(page.getByLabel("الاسم بالكامل")).toHaveValue("كريم سامي");
    await fillCheckout(page, "كريم سامي", "01234567890"); await page.getByRole("button", { name: "أكد الطلب" }).click();
    await expect(page.getByRole("heading", { name: "طلبك اتسجل يا كريم" })).toBeVisible({ timeout: 20_000 });
    await page.goto("/account/orders"); await expect(page.getByRole("link", { name: /^A\d{4}-/ })).toHaveCount(1);
    expect((await page.goto("/admin"))?.url()).not.toContain("/admin"); // عميل عادي مايدخلش الإدارة
    expect((await context.request.get("/api/admin/products")).status()).toBe(403);
    await page.goto("/account"); await page.getByRole("button", { name: "خروج" }).click(); await expect(page).toHaveURL("/");
    await page.goto("/login"); await page.getByLabel("الموبايل أو البريد").fill("01234567890"); await page.getByLabel("كلمة السر").fill("wrong-pass"); await page.getByRole("button", { name: "دخول" }).click();
    await expect(page.getByText("البيانات مش مطابقة")).toBeVisible();
  });

  test("الأمان: API الإدارة مقفولة، والسعر مايتغيرش من المتصفح، وطلب من موقع تاني مرفوض", async ({ request }) => {
    expect((await request.post("/api/admin/products", { data: {} })).status()).toBe(401);
    expect((await request.patch("/api/admin/orders/x", { data: { status: "delivered" } })).status()).toBe(401);
    const p = (await (await request.get("/api/products/white-sugar")).json()).data; expect(p.searchText).toBeUndefined();
    expect((await request.post("/api/cart", { data: { variantId: p.variants[0].id, qty: 1 }, headers: { Origin: "https://evil.example" } })).status()).toBe(403);
    await request.post("/api/cart", { data: { variantId: p.variants[0].id, qty: 1, price: 1 } });
    const body = { name: "تجربة", phone: "01012345678", governorate: "القاهرة", city: "المعادي", address: "شارع 9 عمارة 4", paymentMethod: "cod", expectedTotal: 100, idempotencyKey: "k".repeat(20) };
    const bad = await request.post("/api/orders", { data: body }); expect(bad.status()).toBe(409); expect((await bad.json()).error.code).toBe("total_changed");
    const ok = await (await request.post("/api/orders", { data: { ...body, expectedTotal: p.variants[0].price + 6000 } })).json(); expect(ok.data.number).toBeTruthy();
    const again = await (await request.post("/api/orders", { data: { ...body, expectedTotal: p.variants[0].price + 6000 } })).json(); expect(again.data.number).toBe(ok.data.number); // نفس الضغطة مرتين = طلب واحد
    expect((await request.get("/media/..%2f..%2f.env")).status()).toBe(404);
  });
});

test.describe("الإدارة", () => {
  test("الدخول محمي، والإحصائيات من الداتابيز", async ({ page }) => {
    await page.goto("/admin/products"); await expect(page).toHaveURL(/admin\/login/);
    await adminLogin(page);
    await expect(page.locator("dl > div", { hasText: "المنتجات" }).locator("dd").first()).toHaveText("117");
    await expect(page.locator("dl > div", { hasText: "حملات شغالة" }).locator("dd").first()).toHaveText("1");
    for (const p of ["orders", "products", "products/new", "campaigns", "campaigns/new", "categories", "customers", "settings"]) { expect((await page.goto(`/admin/${p}`))?.status(), p).toBe(200); await expect(page.locator("h1")).toBeVisible(); for (const w of [390, 1360]) { await page.setViewportSize({ width: w, height: 850 }); expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${p}@${w}`).toBeLessThanOrEqual(0); } }
  });

  test("منتج جديد بصورة، ثم تعديل السعر والكمية، ثم حذف", async ({ page }) => {
    await adminLogin(page); await page.goto("/admin/products/new");
    await page.getByLabel("اسم المنتج").fill("جاكيت اختبار"); await page.getByLabel(/الاسم بالإنجليزي/).fill("Test Jacket");
    await page.getByLabel("التصنيف").selectOption({ label: "الملابس / رجالي / جاكيتات" });
    await page.getByLabel(/السعر قبل الخصم/).fill("1000"); await page.getByLabel(/خصم ثابت/).fill("20");
    await expect(page.getByText("السعر للعميل:")).toContainText("800");
    await page.getByLabel("حالة المنتج").selectOption("published"); await page.getByRole("button", { name: "ضيف المنتج" }).click();
    await expect(page.getByText("ارفع صورة واحدة على الأقل قبل النشر").first()).toBeVisible();
    await page.locator('input[type="file"]').setInputFiles({ name: "x.png", mimeType: "image/png", buffer: Buffer.from("not an image") });
    await expect(page.getByText(/مش صورة مدعومة/)).toBeVisible();
    await page.locator('input[type="file"]').setInputFiles({ name: "jacket.png", mimeType: "image/png", buffer: png() });
    await expect(page.getByAltText("صورة 1")).toBeVisible();
    await page.getByText("ولد كل التركيبات مرة واحدة").click(); await page.getByLabel("الألوان، بينهم فاصلة").fill("أسود، أبيض"); await page.getByLabel("المقاسات أو الأحجام").fill("M، L"); await page.getByRole("button", { name: "ولد الصفوف" }).click();
    await expect(page.getByLabel("الكمية")).toHaveCount(4);
    for (const i of [0, 1, 2, 3]) await page.getByLabel("الكمية").nth(i).fill("5");
    await page.getByRole("button", { name: "ضيف المنتج" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "جاكيت اختبار" })).toBeVisible();
    await page.goto("/p/test-jacket"); await expect(page.getByText("800 ج.م").first()).toBeVisible();
    await page.goto("/admin/products?q=جاكيت اختبار"); await page.getByRole("link", { name: "تعديل جاكيت اختبار" }).click();
    await page.getByLabel(/السعر قبل الخصم/).fill("1500"); await page.getByLabel("الكمية").first().fill("0"); await page.getByRole("button", { name: "احفظ التعديلات" }).click(); await expect(page.getByText("التعديلات اتحفظت")).toBeVisible();
    await page.goto("/p/test-jacket"); await expect(page.getByText("1,200 ج.م").first()).toBeVisible();
    await page.goto("/admin/products?q=جاكيت اختبار"); await page.getByLabel("حالة جاكيت اختبار").selectOption("draft"); await expect(page.getByText("حالة المنتج اتغيرت")).toBeVisible();
    expect((await page.goto("/p/test-jacket"))?.status()).toBe(404);
    await page.goto("/admin/products?q=جاكيت اختبار"); page.once("dialog", (d) => d.accept()); await page.getByRole("button", { name: "حذف جاكيت اختبار" }).click(); await expect(page.getByText("المنتج اتحذف")).toBeVisible();
  });

  test("الحملة: إنشاء ونشر، السعر بيتغير، إيقاف، تشغيل، نسخ، وجدولة مستقبلية", async ({ page }) => {
    await adminLogin(page);
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
    const price = async () => { await page.goto("/p/leather-lace-up"); return total((await page.locator("span.text-\\[36px\\]").textContent())!); };
    expect(await price()).toBe(1450);
    await page.goto("/admin/campaigns/new");
    await page.getByLabel("اسم الحملة").fill("عروض الاختبار"); await page.getByLabel("أول يوم").fill(today); await page.getByLabel("آخر يوم").fill(today);
    await page.getByRole("button", { name: "انشر الحملة" }).click(); await expect(page.getByText("ضيف منتج واحد على الأقل قبل نشر الحملة").first()).toBeVisible();
    await page.getByLabel("بحث عن منتج").fill("حذاء جلد برباط"); await page.getByRole("button", { name: /حذاء جلد برباط/ }).click();
    await page.getByLabel("نسبة خصم حذاء جلد برباط").fill("40"); await page.getByRole("button", { name: "انشر الحملة" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "عروض الاختبار" })).toBeVisible(); await expect(page.getByText("الحالة: شغالة")).toBeVisible();
    expect(await price()).toBe(870); await expect(page.getByText("عروض الاختبار")).toBeVisible();
    const row = () => page.locator("li.panel", { hasText: "عروض الاختبار" });
    await page.goto("/admin/campaigns"); await row().getByRole("button", { name: "إيقاف" }).click(); await expect(page.getByText(/الحملة اتوقفت/)).toBeVisible(); expect(await price()).toBe(1450);
    await page.goto("/admin/campaigns"); await row().getByRole("button", { name: "تشغيل" }).click(); await expect(page.getByText("الحملة اتنشرت")).toBeVisible(); expect(await price()).toBe(870);
    await page.goto("/admin/campaigns"); await row().getByRole("link", { name: "تعديل" }).click();
    await page.getByLabel("أول يوم").fill("2026-01-01"); await page.getByLabel("آخر يوم").fill("2026-01-31"); await page.getByRole("button", { name: "احفظ التعديلات" }).click(); await expect(page.getByText(/الحملة اتنشرت|الحملة اتحفظت/)).toBeVisible(); // خلصت
    expect(await price()).toBe(1450);
    await page.goto("/admin/campaigns"); await expect(page.locator("section", { hasText: "خلصت" }).last()).toContainText("عروض الاختبار");
    const href = await row().getByRole("link", { name: "شوفها" }).getAttribute("href"); await page.goto(href!); await expect(page.getByText(/الحملة دي خلصت/)).toBeVisible(); await expect(page.locator("article")).toContainText("1,450");
    await page.goto("/admin/campaigns"); await row().getByRole("link", { name: "تعديل" }).click(); await page.getByLabel("أول يوم").fill("2030-05-01"); await page.getByLabel("آخر يوم").fill("2030-05-31"); await page.getByRole("button", { name: "احفظ التعديلات" }).click(); await expect(page.getByText(/الحملة اتنشرت/)).toBeVisible();
    expect(await price()).toBe(1450); await page.goto("/admin/campaigns"); await expect(page.locator("section", { hasText: "مجدولة وهتشتغل لوحدها" })).toContainText("عروض الاختبار");
    await row().getByRole("button", { name: "انسخها للشهر الجاي" }).click(); await expect(page.getByRole("heading", { level: 1, name: "عروض يونيو" })).toBeVisible();
    await page.goto("/admin/campaigns"); await expect(page.locator("section", { hasText: "مسودات" })).toContainText("عروض يونيو");
  });

  test("الطلب: خطوات الحالة، والمخزون بيرجع عند الإلغاء", async ({ page, request }) => {
    const stock = async () => (await (await request.get("/api/products/whole-seabass")).json()).data.variants[0];
    const before = await stock();
    await request.post("/api/cart", { data: { variantId: before.id, qty: 2 } });
    const mk = async (k: string) => (await (await request.post("/api/orders", { data: { name: "سارة علي", phone: "01155555555", governorate: "أسوان", city: "أسوان", address: "كورنيش النيل عمارة 2", paymentMethod: "cod", expectedTotal: before.price * 2 + 11000, idempotencyKey: k.repeat(18) } })).json()).data.number;
    const n = await mk("a"); expect((await stock()).stock).toBe(before.stock - 2);
    await adminLogin(page); await page.goto(`/admin/orders?q=${n}`); await page.getByRole("link", { name: n }).click();
    await expect(page.getByText("سارة علي").first()).toBeVisible();
    for (const b of ["أكد الطلب", "ابدأ التجهيز", "خرج للشحن", "اتسلم للعميل"]) await page.getByRole("button", { name: b }).click();
    await expect(page.getByText("الطلب مقفول")).toBeVisible(); await expect(page.getByText("مدفوع", { exact: false }).first()).toBeVisible();
    await request.post("/api/cart", { data: { variantId: before.id, qty: 2 } }); const n2 = await mk("b"); expect((await stock()).stock).toBe(before.stock - 4);
    await page.goto(`/admin/orders?q=${n2}`); await page.getByRole("link", { name: n2 }).click(); page.once("dialog", (d) => d.accept()); await page.getByRole("button", { name: "إلغاء الطلب" }).click();
    await expect(page.getByText("الطلب مقفول")).toBeVisible(); expect((await stock()).stock).toBe(before.stock - 2);
    await page.goto("/admin/customers?q=سارة"); await page.getByRole("link", { name: "سارة علي" }).click(); await expect(page.getByText("سجل الطلبات (2)")).toBeVisible();
  });

  test("النسخة الاحتياطية: ملف سليم للإدارة، ومقفولة على أي حد تاني، وفحص الصحة", async ({ page, request }) => {
    expect((await request.get("/api/health")).status()).toBe(200);
    expect((await request.post("/api/admin/backup")).status()).toBe(401);
    await adminLogin(page); await page.goto("/admin/settings");
    const wait = page.waitForEvent("download"); await page.getByRole("button", { name: "نزل نسخة احتياطية" }).click();
    const file = await wait; expect(file.suggestedFilename()).toMatch(/^awel-backup-\d{4}-\d{2}-\d{2}\.zip$/);
    const buf = readFileSync(await file.path()); expect(buf.subarray(0, 2).toString()).toBe("PK"); expect(buf.includes("SQLite format 3")).toBe(true); expect(buf.readUInt32LE(buf.length - 22)).toBe(0x06054b50);
  });

  test("الأقسام والإعدادات", async ({ page }) => {
    await adminLogin(page); await page.goto("/admin/categories"); await page.getByRole("button", { name: "قسم رئيسي جديد" }).click();
    const d = page.getByRole("dialog", { name: "بيانات القسم" }); await d.getByLabel("الاسم", { exact: true }).fill("ألعاب"); await d.getByLabel(/الاسم بالإنجليزي/).fill("Toys"); await d.getByRole("button", { name: "ضيف القسم" }).click(); await expect(page.getByText("القسم اتضاف")).toBeVisible();
    expect((await page.goto("/c/toys"))?.status()).toBe(200); await expect(page.getByText("مفيش منتجات هنا دلوقتي")).toBeVisible();
    await page.goto("/admin/categories"); page.once("dialog", (x) => x.accept()); await page.getByRole("button", { name: "حذف ألعاب" }).click(); await expect(page.getByText("القسم اتحذف")).toBeVisible();
    page.once("dialog", (x) => x.accept()); await page.getByRole("button", { name: "حذف الأرز" }).click(); await expect(page.getByText(/انقلهم لقسم تاني/)).toBeVisible();
    await page.goto("/admin/settings"); await page.getByLabel("شحن القاهرة").fill("75"); await page.getByRole("button", { name: "احفظ مصاريف الشحن" }).click(); await expect(page.getByText("مصاريف الشحن اتحفظت")).toBeVisible();
    await page.getByLabel(/^واتساب/).fill("01012345678"); await page.getByLabel(/وضع التجربة/).uncheck(); await page.getByRole("button", { name: "احفظ الإعدادات" }).click(); await expect(page.getByText("إعدادات المتجر اتحفظت")).toBeVisible();
    await page.goto("/"); await expect(page.getByText("المتجر في مرحلة التجربة")).toHaveCount(0); await expect(page.getByRole("link", { name: "واتساب 01012345678" })).toBeVisible();
    await page.goto("/admin/settings"); await page.getByLabel(/وضع التجربة/).check(); await page.getByRole("button", { name: "احفظ الإعدادات" }).click(); await expect(page.getByText("إعدادات المتجر اتحفظت")).toBeVisible();
  });
});
