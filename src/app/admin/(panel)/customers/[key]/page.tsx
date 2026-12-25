import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/admin/shell";
import { StatusBadge } from "@/components/orders";
import { formatDate } from "@/lib/dates";
import { toWhatsApp } from "@/lib/egypt";
import { formatPrice } from "@/lib/format";
import { customerDetail } from "@/server/admin";
import { requireAdmin } from "@/server/auth";
export const metadata: Metadata = { title: "بيانات العميل" };
export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  await requireAdmin();
  const c = await customerDetail(decodeURIComponent((await params).key));
  if (!c) notFound();
  return (
    <>
      <PageHead title={c.name} text={`${c.registered ? "صاحب حساب" : "زائر"} من ${formatDate(c.since)}`}>{c.phone && <><a href={`tel:${c.phone}`} className="btn btn-line">اتصل</a><a href={`https://wa.me/${toWhatsApp(c.phone)}`} target="_blank" rel="noopener noreferrer" className="btn btn-line">واتساب</a></>}</PageHead>
      <section className="panel mb-6 flex flex-wrap gap-x-10 gap-y-2 p-5"><p>الموبايل: <b dir="ltr">{c.phone || "-"}</b></p><p>البريد: <b dir="ltr">{c.email || "-"}</b></p>{c.orders[0] && <p>آخر عنوان: <b>{c.orders[0].address}، {c.orders[0].city}، {c.orders[0].governorate}</b></p>}</section>
      <section className="panel overflow-hidden"><h2 className="p-5 text-[24px]">سجل الطلبات ({c.orders.length})</h2>{c.orders.length ? <ul className="divide-y divide-line border-t border-line">{c.orders.map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-3 hover:bg-wall"><b dir="ltr">{o.number}</b><span className="text-[14px] text-ink-soft">{formatDate(o.createdAt)}</span><StatusBadge status={o.status} /><b className="mr-auto">{formatPrice(o.total)}</b></Link></li>)}</ul> : <p className="border-t border-line p-5 text-ink-soft">لسه ماطلبش حاجة.</p>}</section>
    </>
  );
}
