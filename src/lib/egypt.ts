import { toLatinDigits } from "./format";

/** المحافظات الـ27 بترتيب تقريبي حسب المنطقة */
export const GOVERNORATES = [
  "القاهرة", "الجيزة", "القليوبية", "الإسكندرية", "البحيرة", "الغربية", "المنوفية", "الدقهلية", "الشرقية", "كفر الشيخ", "دمياط",
  "بورسعيد", "الإسماعيلية", "السويس", "الفيوم", "بني سويف", "المنيا", "أسيوط", "سوهاج", "قنا", "الأقصر", "أسوان",
  "البحر الأحمر", "الوادي الجديد", "مطروح", "شمال سيناء", "جنوب سيناء",
] as const;

/** يقبل 01012345678 أو +201012345678 أو أرقام عربية ومسافات، ويرجع الصيغة المحلية أو null */
export function normalizeEgyptPhone(input: string): string | null {
  let p = toLatinDigits(input).replace(/[^\d+]/g, "");
  p = p.replace(/^\+?20(?=1)/, "0").replace(/^0020(?=1)/, "0");
  return /^01[0125]\d{8}$/.test(p) ? p : null;
}
export const toWhatsApp = (local: string) => `20${local.replace(/^0/, "")}`;
