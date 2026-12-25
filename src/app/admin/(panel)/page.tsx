import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/admin/shell";
import { StatusBadge } from "@/components/orders";
import { formatDateTime } from "@/lib/dates";
import { formatPrice } from "@/lib/format";
import { dashboardStats } from "@/server/admin";
import { requireAdmin } from "@/server/auth";
import { getFlag, getSettings } from "@/server/settings";
export const metadata: Metadata = { title: "الرئيسية" };
export default async function Dashboard() {
  await requireAdmin();
  const [s, settings, weak] = await Promise.all([dashboardStats(), getSettings(), getFlag("defaultAdminPassword")]);
  const max = Math.max(1, ...s.byStatus.map((b) => b.n));
  const cells: [string, number, string, string][] = [
    ["طلبات مستنية تأكيد", s.pending, "/admin/orders?status=pending", `${s.ordersToday} طلب النهارده`], ["كل الطلبات", s.orderCount, "/admin/orders", `${s.deliveredThisMonth.n} اتسلم الشهر ده`],
    ["المنتجات", s.productCount, "/admin/products", `${s.published} منشور`], ["العملاء المسجلين", s.customers, "/admin/customers", "أصحاب الحسابات"], ["حملات شغالة", s.activeCampaigns, "/admin/campaigns", "دلوقتي"],
  ];
  return (
    <>
      <PageHead title="الرئيسية" text="الأرقام محسوبة من قاعدة البيانات لحظة فتح الصفحة."><Link href="/admin/products/new" className="btn btn-line">منتج جديد</Link><Link href="/admin/campaigns/new" className="btn btn-ink">حملة جديدة</Link></PageHead>
      {weak && <p className="mb-4 rounded-paper border-2 border-red bg-white px-4 py-3">لسه بتستخدم كلمة السر المؤقتة. <Link href="/admin/settings#password" className="font-bold underline">غيرها من الإعدادات</Link> دلوقتي.</p>}
      {settings.demoMode && <p className="mb-4 rounded-paper bg-white px-4 py-3">المتجر في وضع التجربة: ظاهر للعملاء إن المنتجات للعرض، ومحجوب عن جوجل. <Link href="/admin/settings" className="font-bold underline">اقفل الوضع ده</Link> لما تكون جاهز تبيع.</p>}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-paper border border-line bg-line md:grid-cols-3 xl:grid-cols-5">
        {cells.map(([label, n, href, sub], i) => <div key={label} className={`relative bg-white p-5 hover:bg-[#f7f8fd] ${i === 0 ? "max-md:col-span-2" : ""}`}><dt className="text-[14px] font-medium"><Link href={href} className="after:absolute after:inset-0">{label}</Link></dt><dd className="mt-1 text-[36px] leading-none font-extrabold">{n}</dd><dd className="mt-1.5 text-[13px] text-ink-soft">{sub}</dd></div>)}
      </dl>
      <div className="mt-6 grid gap-6 *:min-w-0 xl:grid-cols-[1.6fr_1fr]">
        <section className="panel overflow-hidden"><div className="flex items-end justify-between px-5 pt-5 pb-3"><h2 className="text-[24px]">آخر الطلبات</h2><Link href="/admin/orders" className="text-[14px] font-medium underline">كل الطلبات</Link></div>
          {s.recent.length ? <ul className="divide-y divide-line border-t border-line">{s.recent.map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-wall"><b dir="ltr" className="text-[14px]">{o.number}</b><span className="grow">{o.customerName}<span className="block text-[13px] text-ink-soft">{formatDateTime(o.createdAt)}</span></span><StatusBadge status={o.status} /><b>{formatPrice(o.total)}</b></Link></li>)}</ul> : <p className="border-t border-line px-5 py-8 text-ink-soft">لسه مافيش طلبات. أول طلب هيظهر هنا على طول.</p>}
        </section>
        <div className="space-y-6">
          <section className="panel p-5"><h2 className="mb-3 text-[24px]">الطلبات حسب الحالة</h2><ul className="space-y-2.5">{s.byStatus.map((b) => <li key={b.status} className="grid grid-cols-[112px_1fr_32px] items-center gap-3"><Link href={`/admin/orders?status=${b.status}`}><StatusBadge status={b.status} /></Link><span className="h-3 rounded-sm bg-wall"><span className="block h-full rounded-sm bg-ink" style={{ width: `${(b.n / max) * 100}%` }} /></span><b className="text-left">{b.n}</b></li>)}</ul><p className="mt-4 border-t border-line pt-3 text-[14px]">مبيعات اتسلمت الشهر ده: <b>{formatPrice(s.deliveredThisMonth.total)}</b></p></section>
          <section className="panel p-5"><h2 className="mb-3 text-[24px]">كميات قربت تخلص</h2>{s.lowStock.length ? <ul className="space-y-2">{s.lowStock.map((p) => <li key={p.id} className="flex justify-between gap-3"><Link href={`/admin/products/${p.id}`} className="hover:underline">{p.name}</Link><b className="shrink-0 text-red">{Number(p.stock) ? `فاضل ${p.stock}` : "خلص"}</b></li>)}</ul> : <p className="text-ink-soft">كل المنتجات المنشورة عندها أكتر من 5 قطع.</p>}</section>
        </div>
      </div>
    </>
  );
}
