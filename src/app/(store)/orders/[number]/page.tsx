import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, X } from "lucide-react";
import { CancelOrder } from "@/components/auth-forms";
import { StatusBadge } from "@/components/orders";
import { formatDate, formatDateTime } from "@/lib/dates";
import { formatPrice } from "@/lib/format";
import { FLOW, STATUS_HINT, STATUS_LABEL } from "@/lib/order-status";
import { getUser } from "@/server/auth";
import { canView, getOrder } from "@/server/orders";
import { paymentLabel } from "@/server/payments";
export const metadata: Metadata = { title: "تفاصيل الطلب", robots: { index: false }, referrer: "no-referrer" };
export default async function OrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ k?: string; new?: string }> }) {
  const [{ number }, sp, user] = await Promise.all([params, searchParams, getUser()]);
  const o = await getOrder(number);
  if (!o || !canView(o, user, sp.k)) notFound();
  const at = FLOW.indexOf(o.status), cancelled = o.status === "cancelled";
  return (
    <div className="wrap max-w-5xl pt-8">
      {sp.new ? (
        <section className="mb-10 rounded-paper bg-month p-6 sm:p-9"><h1 className="text-[clamp(40px,6vw,64px)]">طلبك اتسجل يا {o.customerName.split(" ")[0]}</h1><p className="mt-2 max-w-[60ch] text-[17px]">رقم الطلب <b dir="ltr">{o.number}</b>. هنكلمك على <span dir="ltr">{o.phone}</span> نأكد التفاصيل، وهتدفع {formatPrice(o.total)} كاش لما يوصلك.</p><p className="mt-2 text-[14px]">احفظ رقم الطلب عشان تتابعه من صفحة <Link href="/track" className="font-bold underline underline-offset-4">تتبع طلبك</Link>.</p>{o.isDemo && <p className="mt-4 w-fit rounded-paper bg-white px-3 py-2 text-[14px] font-medium">المتجر في وضع التجربة، والطلب ده مش هيتشحن.</p>}</section>
      ) : <div className="mb-8 flex flex-wrap items-center gap-4"><h1 className="text-[40px]">طلب <span dir="ltr">{o.number}</span></h1><StatusBadge status={o.status} /><p className="text-ink-soft">{formatDate(o.createdAt)}</p></div>}
      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <div>
          <h2 className="mb-5 text-[28px]">الطلب وصل لفين</h2>
          {cancelled ? <p className="flex items-center gap-3 rounded-paper bg-wall p-4 font-medium"><X className="text-red" /> {STATUS_HINT.cancelled}</p> : (
            <ol>{FLOW.map((s, i) => { const ev = o.events.findLast((e) => e.status === s), done = i <= at; return <li key={s} aria-current={i === at ? "step" : undefined} className="relative flex gap-4 pb-7 last:pb-0">{i < FLOW.length - 1 && <span className={`absolute top-8 right-[15px] h-[calc(100%-2rem)] w-0.5 ${i < at ? "bg-ink" : "bg-line"}`} />}<span className={`grid size-8 shrink-0 place-items-center rounded-full border-2 ${done ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>{done && <Check size={17} />}</span><div className={done ? "" : "text-ink-soft"}><p className="leading-8 font-semibold">{STATUS_LABEL[s]}</p>{i === at && <p className="text-[14px]">{STATUS_HINT[s]}</p>}{ev && <p className="text-[13px] text-ink-soft">{formatDateTime(ev.createdAt)}{ev.note && `، ${ev.note}`}</p>}</div></li>; })}</ol>
          )}
          <h2 className="mt-10 mb-3 text-[28px]">المنتجات</h2>
          <ul className="divide-y divide-line border-y border-line">{o.items.map((i) => <li key={i.id} className="flex items-center gap-4 py-3"><span className="relative size-16 shrink-0 rounded-paper bg-wall">{i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-contain" />}</span><span className="grow">{i.slug ? <Link href={`/p/${i.slug}`} className="font-medium hover:underline">{i.name}</Link> : i.name}<span className="block text-[13px] text-ink-soft">{i.options && `${i.options}، `}الكمية {i.qty}</span></span><b>{formatPrice(i.unitPrice * i.qty)}</b></li>)}</ul>
        </div>
        <aside className="space-y-5 self-start rounded-paper bg-wall p-6">
          <dl className="space-y-2"><div className="flex justify-between"><dt>المنتجات</dt><dd>{formatPrice(o.subtotal)}</dd></div><div className="flex justify-between"><dt>الشحن</dt><dd>{o.shippingFee ? formatPrice(o.shippingFee) : "مجاني"}</dd></div>{o.savings > 0 && <div className="flex justify-between text-ok"><dt>وفرت</dt><dd>{formatPrice(o.savings)}</dd></div>}<div className="flex justify-between border-t-2 border-ink pt-2 text-[18px] font-bold"><dt>الإجمالي</dt><dd>{formatPrice(o.total)}</dd></div></dl>
          <div><h3 className="font-sans text-[15px] font-bold">الدفع</h3><p>{paymentLabel(o.paymentMethod)}</p></div>
          <div><h3 className="font-sans text-[15px] font-bold">التوصيل لـ</h3><p>{o.customerName}<br />{o.address}{o.landmark && `، ${o.landmark}`}<br />{o.city}، {o.governorate}<br /><span dir="ltr">{o.phone}</span></p></div>
          {o.status === "pending" && <CancelOrder number={o.number} orderKey={sp.k} />}
        </aside>
      </div>
    </div>
  );
}
