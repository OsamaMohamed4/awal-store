/** الأسعار داخل النظام بالقرش. */
const whole = new Intl.NumberFormat("en-EG", { maximumFractionDigits: 0 }), exact = new Intl.NumberFormat("en-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatAmount = (piasters: number) => (piasters % 100 ? exact : whole).format(piasters / 100);
export const formatPrice = (piasters: number) => `${formatAmount(piasters)} ج.م`;

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export const toArabicDigits = (v: number | string) => String(v).replace(/\d/g, (d) => AR_DIGITS[+d]);
export const toLatinDigits = (v: string) =>
  v.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));

export const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
export const WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

/** جمع عربي بسيط: plural(3, ["منتج واحد","منتجين","منتجات","منتج"]) */
export function plural(n: number, [one, two, few, many]: [string, string, string, string]) {
  if (n === 1) return one;
  if (n === 2) return two;
  const r = n % 100;
  if (n !== 0 && r >= 3 && r <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}
export const countProducts = (n: number) => plural(n, ["منتج واحد", "منتجين", "منتجات", "منتج"]);
export const countDays = (n: number) => plural(n, ["يوم واحد", "يومين", "أيام", "يوم"]);
