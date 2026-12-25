"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import type { Cart } from "@/server/basket";
import { api, ApiError } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { shippingFor } from "@/lib/pricing";
import { Field, FormError, Submit, useForm } from "./form";
import { useStore } from "./store-provider";

type Defaults = { name: string; phone: string; email: string; governorate: string; city: string; address: string; landmark: string };
export function CheckoutForm({ cart, rates, methods, defaults, demo }: { cart: Cart; rates: { governorate: string; fee: number }[]; methods: { id: string; label: string; description: string }[]; defaults: Defaults; demo: boolean }) {
  const router = useRouter(), f = useForm(), { setCart } = useStore(), key = useRef("");
  const [gov, setGov] = useState(defaults.governorate), [done, setDone] = useState(false);
  useEffect(() => { key.current = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`; }, []);
  const rate = rates.find((r) => r.governorate === gov), fee = rate ? shippingFor(cart.subtotal, rate.fee, cart.freeShippingOver) : null, total = cart.subtotal + (fee ?? 0);
  return (
    // eslint-disable-next-line react-hooks/refs -- المفتاح بيتقري وقت الإرسال بس
    <form noValidate onSubmit={f.submit(async (v) => {
      try {
        const r = await api<{ url: string }>("/api/orders", { method: "POST", body: { ...v, expectedTotal: total, idempotencyKey: key.current } });
        setDone(true); setCart({ ...cart, lines: [], count: 0 }); router.replace(r.url);
      } catch (e) {
        const c = (e as ApiError).code;
        if (c === "total_changed" || c === "cart_changed") router.refresh();
        throw e;
      }
    })} className="grid gap-8 *:min-w-0 lg:grid-cols-[1fr_380px] lg:items-start">
      <div className="space-y-9">
        <fieldset className="grid gap-4 sm:grid-cols-2"><legend className="mb-4 font-display text-[28px]">بيانات المستلم</legend>
          <Field label="الاسم بالكامل" error={f.fields.name}><input name="name" autoComplete="name" defaultValue={defaults.name} /></Field>
          <Field label="رقم الموبايل" error={f.fields.phone} hint="هنكلمك عليه نأكد الطلب"><input name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className="text-right" placeholder="01xxxxxxxxx" defaultValue={defaults.phone} /></Field>
          <Field label="رقم تاني" optional error={f.fields.altPhone}><input name="altPhone" type="tel" inputMode="tel" dir="ltr" className="text-right" /></Field>
          <Field label="البريد الإلكتروني" optional error={f.fields.email}><input name="email" type="email" autoComplete="email" dir="ltr" className="text-right" defaultValue={defaults.email} /></Field>
        </fieldset>
        <fieldset className="grid gap-4 sm:grid-cols-2"><legend className="mb-4 font-display text-[28px]">عنوان التوصيل</legend>
          <Field label="المحافظة" error={f.fields.governorate}><select name="governorate" value={gov} onChange={(e) => setGov(e.target.value)} autoComplete="address-level1"><option value="">اختار المحافظة</option>{rates.map((r) => <option key={r.governorate}>{r.governorate}</option>)}</select></Field>
          <Field label="المدينة أو الحي" error={f.fields.city}><input name="city" autoComplete="address-level2" placeholder="مثال: مدينة نصر" defaultValue={defaults.city} /></Field>
          <Field label="العنوان بالتفصيل" error={f.fields.address} className="sm:col-span-2"><input name="address" autoComplete="street-address" placeholder="الشارع ورقم العمارة والدور والشقة" defaultValue={defaults.address} /></Field>
          <Field label="علامة مميزة" optional error={f.fields.landmark}><input name="landmark" placeholder="مثال: جنب صيدلية" defaultValue={defaults.landmark} /></Field>
          <Field label="ملاحظات للتوصيل" optional error={f.fields.notes}><input name="notes" /></Field>
        </fieldset>
        <fieldset><legend className="mb-3 font-display text-[28px]">طريقة الدفع</legend>
          {methods.map((m, i) => <label key={m.id} className="flex cursor-pointer items-center gap-3 rounded-paper border-2 border-line p-4 has-checked:border-ink has-checked:bg-wall"><input type="radio" name="paymentMethod" value={m.id} defaultChecked={i === 0} className="size-5 accent-ink" /><span><b className="block">{m.label}</b><span className="text-[14px] text-ink-soft">{m.description}</span></span></label>)}
        </fieldset>
      </div>
      <aside className="rounded-paper bg-wall p-6 lg:sticky lg:top-6" aria-label="ملخص الطلب">
        <h2 className="text-[28px]">طلبك</h2>
        <ul className="mt-3 max-h-72 space-y-3 overflow-y-auto">{cart.lines.map((l) => <li key={l.id} className="flex items-center gap-3"><span className="relative size-14 shrink-0 rounded-paper bg-white">{l.image && <Image src={l.image} alt="" fill sizes="56px" className="object-contain" />}</span><span className="grow text-[14px] leading-5">{l.name}<span className="block text-[13px] text-ink-soft">{l.options && `${l.options}، `}الكمية {l.qty}</span></span><b className="shrink-0 text-[14px]">{formatPrice(l.price * l.qty)}</b></li>)}</ul>
        <dl className="mt-5 space-y-2 border-t border-line pt-4">
          <div className="flex justify-between"><dt>المنتجات</dt><dd>{formatPrice(cart.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>الشحن</dt><dd data-testid="shipping">{fee === null ? "اختار المحافظة" : fee === 0 ? "مجاني" : formatPrice(fee)}</dd></div>
          {cart.savings > 0 && <div className="flex justify-between text-ok"><dt>وفرت من العروض</dt><dd className="font-semibold">{formatPrice(cart.savings)}</dd></div>}
          <div className="flex items-baseline justify-between border-t-2 border-ink pt-3 font-bold"><dt>الإجمالي</dt><dd className="text-[24px]">{formatPrice(total)}</dd></div>
        </dl>
        <div className="mt-4 space-y-3"><FormError>{f.error}</FormError>{demo && <p className="text-[13px] text-ink-soft">المتجر في وضع التجربة: الطلب هيتسجل عشان تجرب النظام، ومش هيتشحن ولا هيتحصل فلوس.</p>}<Submit busy={f.busy || done} className="min-h-13 w-full text-[17px]">أكد الطلب</Submit></div>
      </aside>
    </form>
  );
}
