import { toLatinDigits } from "./format";

/** يوحد أشكال الحروف عشان البحث يلاقي "احذيه" لما المنتج مكتوب "أحذية" */
export function normalizeArabic(input: string) {
  return toLatinDigits(input)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** كلمات البحث بعد شيل "ال" التعريف */
export function searchTokens(q: string) {
  return normalizeArabic(q).split(" ").filter(Boolean).map((t) => (t.length > 4 && t.startsWith("ال") ? t.slice(2) : t)).slice(0, 8);
}

export function slugify(input: string) {
  const s = input.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  return s || `item-${Math.random().toString(36).slice(2, 8)}`;
}

/** اسم خانة "المقاس" حسب نوع المنتج */
export const sizeLabel = (size: string) => (/جيجا|تيرا/.test(size) ? "السعة" : /كجم|جم|لتر|مل$/.test(size) ? "الحجم" : "المقاس");
