import { describe, expect, it } from "vitest";
import { cairoParts, cairoToUtc, daysLeft, endOfDay, parseDateInput, startOfDay, toDateInput } from "@/lib/dates";
import { normalizeEgyptPhone } from "@/lib/egypt";
import { formatPrice, plural } from "@/lib/format";
import { bestDiscount, campaignStatus, discounted, shippingFor } from "@/lib/pricing";
import { safeNext } from "@/lib/safe-next";
import { normalizeArabic, searchTokens, slugify } from "@/lib/text";
import { campaignSchema, productSchema } from "@/lib/validation";

describe("الأسعار", () => {
  it("يقرب لنص جنيه تحت 100 جنيه، ولجنيه كامل فوقها", () => {
    expect(discounted(4800, 30)).toBe(3350);
    expect(discounted(185000, 45)).toBe(101800);
    expect(discounted(5000, 0)).toBe(5000);
  });
  it("ياخد الخصم الأعلى ومايجمعش الخصمين", () => expect(bestDiscount(10, 25)).toBe(25));
  it("الشحن المجاني من الحد المحدد، و0 يعني مقفول", () => { expect(shippingFor(150000, 6000, 150000)).toBe(0); expect(shippingFor(149999, 6000, 150000)).toBe(6000); expect(shippingFor(9_000_000, 6000, 0)).toBe(6000); });
  it("تنسيق السعر", () => { expect(formatPrice(101800)).toBe("1,018 ج.م"); expect(formatPrice(3350)).toBe("33.50 ج.م"); });
});
describe("التواريخ بتوقيت القاهرة", () => {
  it("شتوي UTC+2 وصيفي UTC+3", () => { expect(new Date(startOfDay(2026, 12, 1)).toISOString()).toBe("2026-11-30T22:00:00.000Z"); expect(new Date(startOfDay(2026, 7, 1)).toISOString()).toBe("2026-06-30T21:00:00.000Z"); });
  it("نهاية اليوم والتحويل ذهاب ورجوع", () => { expect(toDateInput(parseDateInput("2027-01-31", true))).toBe("2027-01-31"); expect(cairoParts(cairoToUtc(2026, 8, 15, 14, 30))).toMatchObject({ year: 2026, month: 8, day: 15, hour: 14, minute: 30 }); });
  it("الأيام الباقية شامل النهارده", () => { const end = endOfDay(2026, 12, 31); expect(daysLeft(end, cairoToUtc(2026, 12, 22, 23))).toBe(10); expect(daysLeft(end, cairoToUtc(2026, 12, 31, 1))).toBe(1); });
});
describe("حالة الحملة", () => {
  const c = { state: "published" as const, startsAt: 100, endsAt: 200 };
  it("بتتحسب من التاريخ", () => { expect(campaignStatus(c, 50)).toBe("scheduled"); expect(campaignStatus(c, 150)).toBe("active"); expect(campaignStatus(c, 201)).toBe("ended"); expect(campaignStatus({ ...c, state: "paused" }, 150)).toBe("paused"); expect(campaignStatus({ ...c, state: "draft" }, 150)).toBe("draft"); });
});
describe("الموبايل المصري", () => {
  it.each([["01012345678", "01012345678"], ["+20 101 234 5678", "01012345678"], ["٠١٢٣٤٥٦٧٨٩٠", "01234567890"], ["01312345678", null], ["0101234567", null], ["hello", null]])("%s", (a, b) => expect(normalizeEgyptPhone(a)).toBe(b));
});
describe("النصوص", () => {
  it("يوحد الحروف للبحث", () => { expect(normalizeArabic("أحذيةُ رجالى")).toBe("احذيه رجالي"); expect(searchTokens("الأحذية")).toEqual(["احذيه"]); });
  it("slug", () => expect(slugify("Cotton Shirt!")).toBe("cotton-shirt"));
  it("الجمع", () => { const f = ["منتج واحد", "منتجين", "منتجات", "منتج"] as [string, string, string, string]; expect([1, 2, 5, 11, 63].map((n) => plural(n, f))).toEqual(["منتج واحد", "منتجين", "5 منتجات", "11 منتج", "63 منتج"]); });
  it("مايسمحش بتحويل لموقع خارجي", () => { for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", undefined]) expect(safeNext(bad)).toBe("/account"); expect(safeNext("/checkout")).toBe("/checkout"); });
});
describe("التحقق من البيانات", () => {
  const p = { name: "منتج", categoryId: "x", basePrice: 1000, status: "draft", variants: [{ stock: 1 }] };
  it("منتج صحيح", () => expect(productSchema.safeParse(p).success).toBe(true));
  it("يرفض النشر من غير صورة، والسعر السالب، والاختيارات المكررة، ورابط صورة خارجي", () => {
    expect(productSchema.safeParse({ ...p, status: "published" }).success).toBe(false); expect(productSchema.safeParse({ ...p, basePrice: -5 }).success).toBe(false);
    expect(productSchema.safeParse({ ...p, variants: [{ size: "M", stock: 1 }, { size: "M", stock: 2 }] }).success).toBe(false); expect(productSchema.safeParse({ ...p, images: [{ url: "https://x.com/a.webp" }] }).success).toBe(false); expect(productSchema.safeParse({ ...p, images: [{ url: "/media/../../.env" }] }).success).toBe(false);
  });
  it("يرفض حملة نهايتها قبل بدايتها أو خصم فوق 90", () => {
    const c = { name: "عروض", startDate: "2027-01-01", endDate: "2027-01-31", state: "draft", items: [{ productId: "a", discountPercent: 20 }] };
    expect(campaignSchema.safeParse(c).success).toBe(true); expect(campaignSchema.safeParse({ ...c, endDate: "2026-12-01" }).success).toBe(false); expect(campaignSchema.safeParse({ ...c, items: [{ productId: "a", discountPercent: 95 }] }).success).toBe(false);
  });
});
