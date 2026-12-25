"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import type { Cart, CartLine } from "@/server/basket";
import { api, ApiError } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { Qty } from "./qty";
import { useStore } from "./store-provider";
import { useToast } from "./toast";
import { Empty } from "./ui";

export function CartView({ initial }: { initial: Cart }) {
  const [cart, setLocal] = useState(initial), [busy, setBusy] = useState<string | null>(null);
  const { setCart } = useStore(), toast = useToast();
  useEffect(() => { setLocal(initial); setCart(initial); }, [initial, setCart]);
  const apply = (c: Cart) => { setLocal(c); setCart(c); };
  const change = async (l: CartLine, qty: number) => {
    setBusy(l.id);
    try {
      apply(await api<Cart>(`/api/cart/${l.id}`, qty > 0 ? { method: "PATCH", body: { qty } } : { method: "DELETE" }));
      if (qty === 0) toast(`اتشال "${l.name}" من السلة`);
    } catch (e) { toast((e as ApiError).message, { kind: "error" }); }
    setBusy(null);
  };
  if (!cart.lines.length) return <Empty page title="سلتك فاضية" text="ضيف منتجات وهتلاقيها هنا. العروض بتتغير كل شهر."><Link href="/deals" className="btn btn-ink">عروض الشهر</Link><Link href="/products" className="btn btn-line">كل المنتجات</Link></Empty>;
  const remain = cart.freeShippingOver - cart.subtotal;
  return (
    <>
      <h1 className="mb-6 text-[44px]">سلتك</h1>
      <div className="grid gap-8 *:min-w-0 lg:grid-cols-[1fr_360px] lg:items-start">
        <ul className="border-t-2 border-ink">
          {cart.lines.map((l) => (
            <li key={l.id} className={`flex gap-4 border-b border-line py-5 transition-opacity ${busy === l.id ? "opacity-50" : ""}`}>
              <Link href={`/p/${l.slug}`} className="relative size-24 shrink-0 rounded-paper bg-wall sm:size-30">{l.image && <Image src={l.image} alt="" fill sizes="120px" className="object-contain p-1" />}</Link>
              <div className="flex min-w-0 grow flex-col">
                <div className="flex justify-between gap-3"><div><Link href={`/p/${l.slug}`} className="leading-6 font-semibold hover:underline">{l.name}</Link><p className="text-[13.5px] text-ink-soft">{l.options || l.unit}</p></div>
                  <button type="button" onClick={() => change(l, 0)} disabled={busy === l.id} aria-label={`شيل ${l.name} من السلة`} className="-m-2 grid size-10 shrink-0 place-items-center text-ink-soft hover:text-red"><X size={20} /></button></div>
                {!l.available && <p className="err">{l.stock < 1 ? "خلص من المخزون. شيله عشان تكمل الطلب." : `المتاح ${l.stock} بس. قلل الكمية.`}</p>}
                <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
                  <Qty value={l.qty} max={Math.min(20, l.stock)} onChange={(q) => change(l, q)} disabled={busy === l.id} name={l.name} removable />
                  <p className="text-left"><b className="text-[18px]">{formatPrice(l.price * l.qty)}</b>{l.percent > 0 && <s className="strike-price block text-[13px] text-ink-soft">{formatPrice(l.listPrice * l.qty)}</s>}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className="rounded-paper bg-wall p-6 lg:sticky lg:top-6" aria-label="ملخص السلة">
          <h2 className="text-[28px]">ملخص الطلب</h2>
          <dl className="mt-4 space-y-2">
            <div className="flex justify-between"><dt>السعر قبل الخصم</dt><dd>{formatPrice(cart.listTotal)}</dd></div>
            {cart.savings > 0 && <div className="flex justify-between font-semibold text-ok"><dt>وفرت</dt><dd>{formatPrice(cart.savings)}</dd></div>}
            <div className="flex justify-between"><dt>الشحن</dt><dd className="text-ink-soft">{remain <= 0 && cart.freeShippingOver > 0 ? "مجاني" : "حسب المحافظة"}</dd></div>
            <div className="flex items-baseline justify-between border-t-2 border-ink pt-3 text-[17px] font-bold"><dt>الإجمالي</dt><dd className="text-[23px]">{formatPrice(cart.subtotal)}</dd></div>
          </dl>
          {cart.freeShippingOver > 0 && remain > 0 && <div className="mt-4"><p className="text-[13.5px]">ضيف بـ <b>{formatPrice(remain)}</b> كمان والشحن يبقى مجاني</p><div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white"><div className="h-full bg-ink transition-[width] duration-300" style={{ width: `${Math.round((cart.subtotal / cart.freeShippingOver) * 100)}%` }} /></div></div>}
          {cart.hasIssues ? <><button disabled className="btn btn-ink mt-5 w-full">كمل الطلب</button><p className="err">عدل المنتجات اللي عليها ملحوظة الأول.</p></> : <Link href="/checkout" className="btn btn-ink mt-5 min-h-12 w-full text-[17px]">كمل الطلب</Link>}
          <Link href="/products" className="mt-3 block text-center text-[14px] font-medium hover:underline">كمل تسوق</Link>
        </aside>
      </div>
    </>
  );
}
