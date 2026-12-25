import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/admin/shell";
import { StatusBadge } from "@/components/orders";
import { Pager } from "@/components/ui";
import { ORDER_STATUSES } from "@/db/schema";
import { formatDateTime } from "@/lib/dates";
import { formatPrice } from "@/lib/format";
import { STATUS_LABEL } from "@/lib/order-status";
import { adminOrders } from "@/server/admin";
import { requireAdmin } from "@/server/auth";
export const metadata: Metadata = { title: "الطلبات" };
export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireAdmin();
  const sp = await searchParams, res = await adminOrders({ status: sp.status, q: sp.q, page: Number(sp.page) || 1 });
  const href = (o: { status?: string; page?: number }) => { const u = new URLSearchParams(); if (o.status) u.set("status", o.status); if (sp.q) u.set("q", sp.q); if (o.page && o.page > 1) u.set("page", String(o.page)); return `/admin/orders${u.size ? `?${u}` : ""}`; };
  return (
    <>
      <PageHead title="الطلبات" text={`${res.total} طلب`} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href={href({})} aria-current={!sp.status ? "page" : undefined} className={`btn btn-sm ${!sp.status ? "btn-ink" : "border-line bg-white"}`}>الكل</Link>{ORDER_STATUSES.map((s) => <Link key={s} href={href({ status: s })} aria-current={sp.status === s ? "page" : undefined} className={`btn btn-sm ${sp.status === s ? "btn-ink" : "border-line bg-white hover:border-ink"}`}>{STATUS_LABEL[s]}</Link>)}
        <form className="mr-auto flex gap-2">{sp.status && <input type="hidden" name="status" value={sp.status} />}<input name="q" defaultValue={sp.q} placeholder="رقم الطلب أو الموبايل أو الاسم" aria-label="بحث في الطلبات" className="field w-64" /><button className="btn btn-line">بحث</button></form>
      </div>
      <div className="panel relative overflow-x-auto">{res.items.length ? <table className="w-full min-w-[760px] text-right"><thead><tr className="text-[13.5px] text-ink-soft">{["رقم الطلب", "العميل", "المحافظة", "القطع", "الإجمالي", "الحالة", "التاريخ"].map((h) => <th key={h} scope="col" className="p-3 font-medium">{h}</th>)}</tr></thead><tbody>{res.items.map((o) => <tr key={o.id} className="relative border-t border-line hover:bg-wall"><td className="p-3 font-bold"><Link href={`/admin/orders/${o.id}`} className="after:absolute after:inset-0" dir="ltr">{o.number}</Link></td><td className="p-3">{o.customerName}<span className="block text-[13px] text-ink-soft" dir="ltr">{o.phone}</span></td><td className="p-3">{o.governorate}</td><td className="p-3">{o.itemCount}</td><td className="p-3 font-bold whitespace-nowrap">{formatPrice(o.total)}</td><td className="p-3"><StatusBadge status={o.status} /></td><td className="p-3 text-[14px] whitespace-nowrap">{formatDateTime(o.createdAt)}</td></tr>)}</tbody></table> : <p className="p-10 text-center text-ink-soft">{sp.q || sp.status ? "مفيش طلبات بالبحث ده." : "لسه مافيش طلبات. أول طلب هيظهر هنا."}</p>}</div>
      <Pager page={res.page} pages={res.pages} href={(p) => href({ status: sp.status, page: p })} />
    </>
  );
}
