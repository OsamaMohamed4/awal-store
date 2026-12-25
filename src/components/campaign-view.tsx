import type { CSSProperties } from "react";
import Link from "next/link";
import { Crumbs, Empty } from "./ui";
import { Listing, type Params } from "./listing";
import { MonthStrip } from "./month-strip";
import { ProductGrid } from "./product-card";
import { toArabicDigits } from "@/lib/format";
import { cairoParts, daysLeft, formatDate, formatDayMonth } from "@/lib/dates";
import { campaignStatus } from "@/lib/pricing";
import { MONTHS } from "@/lib/format";
import { campaignProductIds, getCards, type Campaign } from "@/server/catalog";

/** صفحة الحملة بحالاتها: شغالة، جاية، موقوفة، أو خلصت. السعر دايمًا هو السعر الفعلي دلوقتي. */
export async function CampaignView({ c, others, sp, path }: { c: Campaign; others: Campaign[]; sp: Params; path: string }) {
  const now = Date.now(), status = campaignStatus(c, now), live = status === "active", left = daysLeft(c.endsAt, now);
  const banner = { ended: `الحملة دي خلصت يوم ${formatDate(c.endsAt)}، والمنتجات رجعت لسعرها العادي.`, scheduled: `الحملة هتبدأ يوم ${formatDate(c.startsAt)}. الأسعار الجديدة هتظهر في ميعادها.`, paused: "الحملة دي متوقفة مؤقتًا، والمنتجات بسعرها العادي.", draft: "", active: "" }[status];
  return (
    <div style={{ "--month": c.color } as CSSProperties}>
      <section className={live ? "bg-month" : "bg-wall"}>
        <div className="wrap"><Crumbs items={[{ label: "عروض الشهر", href: path === "/deals" ? undefined : "/deals" }, ...(path === "/deals" ? [] : [{ label: c.name }])]} />
          <div className="flex flex-wrap items-end justify-between gap-6 pt-2 pb-9">
            <div className="max-w-2xl"><h1 className="text-[clamp(46px,7vw,88px)]">{c.name}</h1><p className="mt-2 text-[18px]">{banner || c.headline}</p>{live && c.description && <p className="mt-1">{c.description}</p>}</div>
            {live && <p className="sheet"><span className="sheet-torn block bg-white px-7 pt-4 pb-7 text-center font-display leading-none"><span className="block text-[20px]">{left === 1 ? "آخر يوم" : "باقي"}</span><span className="block text-[74px]">{toArabicDigits(left)}</span><span className="block text-[18px]">{left === 1 ? "النهارده" : left <= 10 && left > 2 ? "أيام" : "يوم"}</span></span></p>}
          </div>
        </div>
        {live && <div className="border-t-2 border-ink"><div className="wrap"><MonthStrip c={c} now={now} /></div></div>}
      </section>
      <div className="wrap pt-8">
        {live ? <Listing base={{ campaignId: c.id, sort: "discount" }} sp={sp} path={path} showDeals={false} emptyTitle="مفيش منتجات في الحملة بالمواصفات دي" />
          : <Ended id={c.id} status={status} />}
        {others.length > 0 && (
          <section className="mt-16 border-t-2 border-ink pt-6" aria-label="حملات تانية"><h2 className="mb-4 text-[30px]">حملات تانية</h2>
            <ul className="flex flex-wrap gap-3">{others.slice(0, 8).map((o) => { const s = campaignStatus(o, now), p = cairoParts(o.startsAt); return <li key={o.id}><Link href={`/deals/${o.slug}`} className="flex items-center gap-3 rounded-paper border border-line p-2 pl-5 hover:border-ink"><span className={`grid size-14 place-items-center rounded-paper pt-1 font-display text-[24px] leading-none ${s === "ended" ? "bg-wall text-ink-soft" : ""}`} style={s === "ended" ? undefined : { background: o.color }}>{toArabicDigits(p.month)}</span><span><b className="block">{o.name}</b><span className="text-[13px] text-ink-soft">{{ ended: "خلصت", scheduled: `هتبدأ ${formatDayMonth(o.startsAt)}`, active: `شغالة لحد ${formatDayMonth(o.endsAt)}`, paused: "متوقفة", draft: "" }[s] || MONTHS[p.month - 1]}</span></span></Link></li>; })}</ul>
          </section>
        )}
      </div>
    </div>
  );
}
async function Ended({ id, status }: { id: string; status: string }) {
  const items = await getCards(await campaignProductIds(id));
  if (!items.length) return <Empty title="مفيش منتجات في الحملة دي" text="شوف العروض الشغالة دلوقتي."><Link href="/deals" className="btn btn-ink">عروض الشهر</Link></Empty>;
  return <><h2 className="mb-5 text-[30px]">{status === "scheduled" ? "المنتجات المشاركة، بسعرها الحالي" : "منتجات كانت في الحملة، بسعرها الحالي"}</h2><ProductGrid items={items} /></>;
}
