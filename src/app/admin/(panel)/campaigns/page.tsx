import type { Metadata } from "next";
import Link from "next/link";
import { CampaignActions } from "@/components/admin/campaign-actions";
import { PageHead } from "@/components/admin/shell";
import { countDays, countProducts } from "@/lib/format";
import { daysLeft, formatDate } from "@/lib/dates";
import { CAMPAIGN_LABEL, type CampaignStatus } from "@/lib/pricing";
import { adminCampaigns } from "@/server/admin";
import { requireAdmin } from "@/server/auth";
export const metadata: Metadata = { title: "الحملات" };
const ORDER: CampaignStatus[] = ["active", "scheduled", "draft", "paused", "ended"];
const TITLE: Record<CampaignStatus, string> = { active: "شغالة دلوقتي", scheduled: "مجدولة وهتشتغل لوحدها", draft: "مسودات", paused: "موقوفة", ended: "خلصت" };
export default async function Page() {
  await requireAdmin();
  const all = await adminCampaigns();
  return (
    <>
      <PageHead title="حملات الخصومات" text="كل حملة بتبدأ وبتخلص لوحدها في ميعادها، والأسعار بتتغير معاها."><Link href="/admin/campaigns/new" className="btn btn-ink">حملة جديدة</Link></PageHead>
      {!all.length && <p className="panel p-10 text-center text-ink-soft">لسه مافيش حملات. اعمل أول حملة وحدد منتجاتها وخصوماتها.</p>}
      {ORDER.map((s) => { const list = all.filter((c) => c.status === s); return list.length > 0 && (
        <section key={s} className="mb-8"><h2 className="mb-3 text-[24px]">{TITLE[s]}</h2>
          <ul className="space-y-3">{list.map((c) => <li key={c.id} className="panel flex flex-wrap items-center gap-x-6 gap-y-3 overflow-hidden pl-4"><span className={`w-3 self-stretch ${s === "ended" ? "opacity-40" : ""}`} style={{ background: c.color }} /><div className="min-w-56 grow py-4"><p className="font-display text-[24px] leading-tight">{c.name}</p><p className="text-[14px] text-ink-soft">{formatDate(c.startsAt)} لـ {formatDate(c.endsAt)}{s === "active" && `، باقي ${countDays(daysLeft(c.endsAt))}`}</p></div><p className="text-[14px]"><b>{countProducts(c.products)}</b>{c.products > 0 && <><br />خصم {c.min === c.max ? `${c.max}%` : `${c.min}% - ${c.max}%`}</>}</p><span className="sr-only">{CAMPAIGN_LABEL[s]}</span><CampaignActions id={c.id} slug={c.slug} name={c.name} status={c.status} /></li>)}</ul>
        </section>); })}
    </>
  );
}
