import type { Campaign } from "@/server/catalog";
import { cairoParts } from "@/lib/dates";
import { MONTHS, toArabicDigits } from "@/lib/format";

/** شريط أيام الحملة: اللي فات متشطب، النهارده متعلم عليه، وآخر يوم أحمر. ده العداد التنازلي بتاع المتجر. */
export function MonthStrip({ c, now }: { c: Campaign; now: number }) {
  const s = cairoParts(c.startsAt), e = cairoParts(c.endsAt), t = cairoParts(now), D = 86400000;
  const a = Date.UTC(s.year, s.month - 1, s.day), b = Date.UTC(e.year, e.month - 1, e.day), today = Date.UTC(t.year, t.month - 1, t.day), n = Math.round((b - a) / D) + 1;
  if (n > 45) return null;
  return (
    <ol className="flex items-stretch" aria-label={`أيام ${c.name}`}>
      {Array.from({ length: n }, (_, i) => {
        const at = a + i * D, d = new Date(at), done = at < today, isToday = at === today, last = i === n - 1;
        const mobile = at >= today - D && at <= today + 4 * D || last;
        return (
          <li key={i} aria-current={isToday ? "date" : undefined} className={`${mobile ? "flex" : "hidden lg:flex"} h-14 min-w-0 flex-1 items-center justify-center border-r border-ink/15 font-display text-[21px] leading-none first:border-r-0 lg:h-12 lg:text-[18px] ${done ? "day-done text-ink/45" : ""} ${isToday ? "bg-ink text-white" : ""} ${last && !isToday ? "bg-red text-white" : ""}`}>
            <span className="pt-1">{toArabicDigits(d.getUTCDate())}<span className="sr-only"> {MONTHS[d.getUTCMonth()]}{done ? "، فات" : isToday ? "، النهارده" : last ? "، آخر يوم" : ""}</span></span>
          </li>
        );
      })}
    </ol>
  );
}
export function CalendarSheet({ now, className = "" }: { now: number; className?: string }) {
  const t = cairoParts(now), day = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"][t.weekday];
  return (
    <div className={`sheet ${className}`} aria-hidden="true">
      <div className="sheet-torn bg-white pb-6 text-center text-ink">
        <div className="flex items-center justify-center gap-3 bg-ink px-4 pt-6 pb-1.5 font-display text-white"><span className="text-[clamp(20px,2.4vw,30px)] leading-tight">{MONTHS[t.month - 1]} {toArabicDigits(t.year)}</span></div>
        <p className={`pt-3 font-display text-[clamp(20px,2.3vw,30px)] leading-none ${t.weekday === 5 ? "text-red" : ""}`}>{day}</p>
        <p className="pb-6 font-display text-[clamp(120px,17vw,225px)] leading-[.9]">{toArabicDigits(t.day)}</p>
      </div>
      {["right-[22%]", "left-[22%]"].map((p) => <span key={p} className={`absolute -top-3 ${p} h-8 w-3 rounded-full border-[3px] border-ink bg-month`} />)}
    </div>
  );
}
