"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LoaderCircle, ShoppingCart, Truck, Undo2, Wallet } from "lucide-react";
import type { ProductDetail } from "@/server/catalog";
import { formatPrice } from "@/lib/format";
import { sizeLabel } from "@/lib/text";
import { HeartButton } from "./buy-buttons";
import { Qty } from "./qty";
import { useStore } from "./store-provider";

type P = Pick<ProductDetail, "id" | "name" | "unit" | "status" | "percent" | "variants" | "images" | "campaign">;
export function ProductView({ p, campaignNote, demo, children }: { p: P; campaignNote: string; demo: boolean; children?: React.ReactNode }) {
  const { add } = useStore();
  const colors = useMemo(() => [...new Map(p.variants.filter((v) => v.color).map((v) => [v.color, v.colorHex])).entries()], [p.variants]);
  const first = p.variants.find((v) => v.stock > 0) ?? p.variants[0];
  const [color, setColor] = useState(first?.color ?? ""), [size, setSize] = useState<string | null>(null), [qty, setQty] = useState(1), [busy, setBusy] = useState(false), [warn, setWarn] = useState(false);
  const imgs = p.images, [shot, setShot] = useState(() => Math.max(0, imgs.findIndex((i) => i.color === first?.color)));
  const sizes = p.variants.filter((v) => v.color === color && v.size), needSize = sizes.length > 0;
  const autoSize = sizes.length === 1 ? sizes[0].size : size;
  const chosen = p.variants.find((v) => v.color === color && (!needSize || v.size === autoSize)), v = needSize && !autoSize ? undefined : chosen;
  const shown = v ?? sizes.find((s) => s.stock > 0) ?? first, off = p.status !== "published", soldOut = v ? v.stock < 1 : p.variants.every((x) => x.stock < 1);
  const pickColor = (c: string) => { setColor(c); setSize((s) => (p.variants.some((x) => x.color === c && x.size === s) ? s : null)); setQty(1); const i = imgs.findIndex((x) => x.color === c); if (i >= 0) setShot(i); };
  const buy = async () => {
    if (!v) { setWarn(true); return; }
    setBusy(true); if (await add(v.id, qty)) setQty(1); setBusy(false);
  };
  return (
    <div className="grid gap-8 *:min-w-0 lg:grid-cols-[1.08fr_1fr] lg:gap-14">
      <div className="lg:sticky lg:top-6 lg:self-start">
        <div className="relative aspect-square overflow-hidden rounded-paper bg-wall">
          {imgs[shot] && <Image key={imgs[shot].url} src={imgs[shot].url} alt={`${p.name}${imgs[shot].color ? `، ${imgs[shot].color}` : ""}`} fill priority sizes="(min-width:1024px) 640px, 100vw" className="object-contain p-3" />}
          {p.percent > 0 && <span className="tag absolute top-0 right-5 px-4 pt-2.5"><span className="text-[34px]">{p.percent}%</span><span className="text-[16px]">خصم</span></span>}
        </div>
        {imgs.length > 1 && <ul className="mt-3 flex flex-wrap gap-2.5">{imgs.map((im, i) => <li key={im.id}><button type="button" onClick={() => setShot(i)} aria-label={`صورة ${i + 1}`} aria-current={i === shot} className={`relative block size-18 overflow-hidden rounded-paper border-2 bg-wall sm:size-20 ${i === shot ? "border-ink" : "border-transparent hover:border-line"}`}><Image src={im.url} alt="" fill sizes="80px" className="object-contain p-1" /></button></li>)}</ul>}
      </div>
      <div>
        <h1 className="text-[34px] sm:text-[44px]">{p.name}</h1>{p.unit && <p className="text-[15px] text-ink-soft">{p.unit}</p>}
        <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1" aria-live="polite">
          <span className="text-[36px] leading-none font-extrabold">{formatPrice(shown.price)}</span>
          {p.percent > 0 && <><s className="strike-price text-[18px] text-ink-soft"><span className="sr-only">بدل </span>{formatPrice(shown.listPrice)}</s><span className="font-semibold text-ok">هتوفر {formatPrice(shown.listPrice - shown.price)}</span></>}
        </div>
        {p.campaign && <p className="mt-3 w-fit rounded-paper bg-month px-3 py-1.5 text-[14px]"><Link href={`/deals/${p.campaign.slug}`} className="font-bold underline underline-offset-4">{p.campaign.name}</Link> {campaignNote}</p>}
        {colors.length > 0 && <fieldset className="mt-7"><legend className="label">اللون: <span className="font-normal">{color}</span></legend><div className="flex flex-wrap gap-2.5">{colors.map(([c, hex]) => <button key={c} type="button" onClick={() => pickColor(c)} aria-pressed={c === color} aria-label={c} title={c} className={`grid size-11 place-items-center rounded-full border-2 ${c === color ? "border-ink" : "border-line hover:border-ink-soft"}`}><span className="size-7.5 rounded-full border border-ink/20" style={{ background: hex }} /></button>)}</div></fieldset>}
        {needSize && (
          <fieldset className="mt-6"><legend className="label">{sizeLabel(sizes[0].size)}</legend>
            <div className="flex flex-wrap gap-2">{sizes.map((s) => <button key={s.id} type="button" disabled={s.stock < 1} aria-pressed={s.size === autoSize} onClick={() => { setSize(s.size); setQty(1); setWarn(false); }} className={`btn min-w-13 px-3 ${s.size === autoSize ? "btn-ink" : "border-line hover:border-ink"} ${s.stock < 1 ? "day-done" : ""}`}>{s.size}{s.stock < 1 && <span className="sr-only"> (خلص)</span>}</button>)}</div>
            {warn && !v && <p className="err" role="alert">اختار {sizeLabel(sizes[0].size)} الأول</p>}
          </fieldset>
        )}
        <div className="mt-7 flex flex-wrap items-stretch gap-3">
          {!off && !soldOut && <Qty value={qty} max={Math.min(20, v?.stock ?? 20)} onChange={setQty} name={p.name} />}
          <button type="button" onClick={buy} disabled={off || soldOut || busy} className="btn btn-ink min-h-12 grow px-8 text-[17px]">{busy ? <LoaderCircle size={20} className="animate-spin" /> : !off && !soldOut && <ShoppingCart size={20} className="-scale-x-100" />}{off ? "غير متاح دلوقتي" : soldOut ? "الكمية خلصت" : "أضف للسلة"}</button>
        </div>
        {v && v.stock > 0 && v.stock <= 5 && !off && <p className="mt-2 text-[14px] font-medium text-red">فاضل {v.stock} بس من الاختيار ده</p>}
        <HeartButton productId={p.id} name={p.name} label className="mt-4 inline-flex items-center gap-2 font-medium hover:underline" />
        <ul className="mt-7 space-y-2.5 border-y border-line py-5 text-[14.5px]">
          <li className="flex gap-3"><Wallet size={20} className="shrink-0" /> الدفع كاش عند الاستلام</li>
          <li className="flex gap-3"><Truck size={20} className="shrink-0" /> الشحن لكل المحافظات، والمصاريف بتظهر قبل ما تأكد الطلب</li>
          <li className="flex gap-3"><Undo2 size={20} className="shrink-0" /><Link href="/pages/returns" className="underline underline-offset-4">سياسة الاستبدال والاسترجاع</Link></li>
        </ul>
        {demo && <p className="mt-4 text-[13px] text-ink-soft">منتج تجريبي للعرض. مش متاح للبيع الفعلي دلوقتي.</p>}
        {children}
      </div>
    </div>
  );
}
