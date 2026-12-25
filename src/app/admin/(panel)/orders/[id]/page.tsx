import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton, OrderActions, PrintButton } from "@/components/admin/order-actions";
import { PageHead } from "@/components/admin/shell";
import { StatusBadge } from "@/components/orders";
import { db, orders } from "@/db";
import { formatDateTime } from "@/lib/dates";
import { toWhatsApp } from "@/lib/egypt";
import { formatPrice } from "@/lib/format";
import { requireAdmin } from "@/server/auth";
import { getOrder, orderMessage } from "@/server/orders";
import { paymentLabel } from "@/server/payments";
import { getSettings } from "@/server/settings";
export const metadata: Metadata = { title: "تفاصيل الطلب" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const [row] = await db.select({ number: orders.number }).from(orders).where(eq(orders.id, (await params).id)), o = row && (await getOrder(row.number));
  if (!o) notFound();
  const msg = orderMessage(o, (await getSettings()).storeName, o.items);
  return (
    <>
      <PageHead title={`طلب ${o.number}`} text={formatDateTime(o.createdAt)}><PrintButton /></PageHead>
      {o.isDemo && <p className="mb-4 rounded-paper bg-white px-4 py-3">الطلب ده اتعمل والمتجر في وضع التجربة.</p>}
      <div className="grid gap-6 *:min-w-0 xl:grid-cols-[1fr_380px] xl:items-start">
        <div className="space-y-6">
          <section className="panel p-5 sm:p-6"><div className="mb-4 flex items-center gap-3"><h2 className="text-[24px]">المنتجات</h2><StatusBadge status={o.status} /></div>
            <table className="w-full text-right"><tbody>{o.items.map((i) => <tr key={i.id} className="border-t border-line"><td className="w-16 py-2.5"><span className="relative block size-14 rounded-paper bg-wall">{i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-contain" />}</span></td><td className="p-2.5">{i.productId ? <Link href={`/admin/products/${i.productId}`} className="font-semibold hover:underline">{i.name}</Link> : <b>{i.name}</b>}<span className="block text-[13px] text-ink-soft">{[i.options, i.sku, i.campaignName].filter(Boolean).join("، ")}</span></td><td className="p-2.5 whitespace-nowrap">{i.qty} × {formatPrice(i.unitPrice)}{i.listPrice > i.unitPrice && <s className="strike-price block text-[13px] text-ink-soft">{formatPrice(i.listPrice)}</s>}</td><td className="py-2.5 text-left font-bold whitespace-nowrap">{formatPrice(i.unitPrice * i.qty)}</td></tr>)}</tbody></table>
            <dl className="mt-2 mr-auto max-w-xs space-y-1.5 border-t-2 border-ink pt-3"><div className="flex justify-between"><dt>المنتجات</dt><dd>{formatPrice(o.subtotal)}</dd></div><div className="flex justify-between"><dt>الشحن</dt><dd>{o.shippingFee ? formatPrice(o.shippingFee) : "مجاني"}</dd></div>{o.savings > 0 && <div className="flex justify-between text-ok"><dt>خصومات</dt><dd>{formatPrice(o.savings)}</dd></div>}<div className="flex justify-between text-[18px] font-bold"><dt>الإجمالي</dt><dd>{formatPrice(o.total)}</dd></div></dl>
          </section>
          <section className="panel no-print p-5 sm:p-6"><h2 className="mb-3 text-[24px]">رسالة التأكيد</h2><p className="mb-3 text-[14px] text-ink-soft">مفيش إرسال تلقائي. افتحها في واتساب وابعتها بنفسك، أو انسخها.</p><p className="rounded-paper bg-wall p-4 text-[14px] leading-7 whitespace-pre-line">{msg}</p><div className="mt-3 flex flex-wrap gap-2"><a className="btn btn-sm btn-ink" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${toWhatsApp(o.phone)}?text=${encodeURIComponent(msg)}`}>افتحها في واتساب</a><CopyButton text={msg} /></div></section>
        </div>
        <aside className="space-y-6">
          <section className="panel no-print p-5"><h2 className="mb-3 text-[24px]">الخطوة الجاية</h2><OrderActions id={o.id} status={o.status} /></section>
          <section className="panel p-5"><h2 className="mb-3 text-[24px]">العميل</h2><p className="font-semibold"><Link href={`/admin/customers/${o.userId ?? `guest-${o.phone}`}`} className="hover:underline">{o.customerName}</Link></p><p><a href={`tel:${o.phone}`} dir="ltr" className="hover:underline">{o.phone}</a>{o.altPhone && <> أو <a href={`tel:${o.altPhone}`} dir="ltr" className="hover:underline">{o.altPhone}</a></>}</p>{o.email && <p dir="ltr" className="text-right">{o.email}</p>}<h3 className="mt-4 font-sans text-[15px] font-bold">العنوان</h3><p>{o.address}{o.landmark && `، ${o.landmark}`}<br />{o.city}، {o.governorate}</p>{o.notes && <><h3 className="mt-4 font-sans text-[15px] font-bold">ملاحظات العميل</h3><p>{o.notes}</p></>}<h3 className="mt-4 font-sans text-[15px] font-bold">الدفع</h3><p>{paymentLabel(o.paymentMethod)}، {o.paymentStatus === "paid" ? "مدفوع" : "لسه ماتدفعش"}</p></section>
          <section className="panel p-5"><h2 className="mb-3 text-[24px]">سجل الطلب</h2><ol className="space-y-3">{[...o.events].reverse().map((e) => <li key={e.id}><StatusBadge status={e.status} /> <span className="text-[13px] text-ink-soft">{formatDateTime(e.createdAt)}</span>{e.note && <p className="text-[14px]">{e.note}</p>}</li>)}</ol></section>
        </aside>
      </div>
    </>
  );
}
