import { MONTHS, WEEKDAYS } from "./format";

/** كل مواعيد الحملات بتوقيت القاهرة (مع مراعاة التوقيت الصيفي) بغض النظر عن توقيت السيرفر. */
const TZ = "Africa/Cairo";
const partsFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
});

export type CairoParts = { year: number; month: number; day: number; hour: number; minute: number; weekday: number };

export function cairoParts(ms: number): CairoParts {
  const p = Object.fromEntries(partsFmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  const year = +p.year, month = +p.month, day = +p.day;
  return { year, month, day, hour: +p.hour, minute: +p.minute, weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay() };
}

function offsetAt(ms: number) {
  const p = cairoParts(ms);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 60000) * 60000;
}

/** يحول تاريخ ووقت بتوقيت القاهرة إلى epoch ms */
export function cairoToUtc(year: number, month: number, day: number, hour = 0, minute = 0, second = 0, ms = 0) {
  const wall = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  let utc = wall - offsetAt(wall);
  utc = wall - offsetAt(utc);
  return utc;
}

export const startOfDay = (y: number, m: number, d: number) => cairoToUtc(y, m, d);
export const endOfDay = (y: number, m: number, d: number) => cairoToUtc(y, m, d, 23, 59, 59, 999);
export const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

export function addMonths(y: number, m: number, n: number) {
  const t = y * 12 + (m - 1) + n;
  return { year: Math.floor(t / 12), month: (((t % 12) + 12) % 12) + 1 };
}

/** "2026-12-31" */
export function toDateInput(ms: number) {
  const p = cairoParts(ms);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}
export function parseDateInput(value: string, end = false) {
  const [y, m, d] = value.split("-").map(Number);
  return end ? endOfDay(y, m, d) : startOfDay(y, m, d);
}

export const formatDate = (ms: number) => { const p = cairoParts(ms); return `${p.day} ${MONTHS[p.month - 1]} ${p.year}`; };
export const formatDayMonth = (ms: number) => { const p = cairoParts(ms); return `${p.day} ${MONTHS[p.month - 1]}`; };
export function formatDateTime(ms: number) {
  const p = cairoParts(ms);
  const h = p.hour % 12 || 12;
  return `${p.day} ${MONTHS[p.month - 1]} ${p.year}، ${h}:${String(p.minute).padStart(2, "0")} ${p.hour < 12 ? "ص" : "م"}`;
}
export const weekdayName = (ms: number) => WEEKDAYS[cairoParts(ms).weekday];

/** عدد الأيام الباقية شامل النهارده (1 = آخر يوم) */
export function daysLeft(endsAt: number, now = Date.now()) {
  const a = cairoParts(now), b = cairoParts(endsAt);
  return Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86400000) + 1;
}
