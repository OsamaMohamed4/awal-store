import Image from "next/image";
import Link from "next/link";
import type { Card } from "@/server/catalog";
import { formatPrice } from "@/lib/format";
import { formatDayMonth } from "@/lib/dates";
import { AddButton, HeartButton } from "./buy-buttons";

export function DiscountTag({ percent, className = "" }: { percent: number; className?: string }) {
  if (percent <= 0) return null;
  return <span className={`tag ${className}`}><span className="text-[21px]">{percent}%</span><span className="text-[12px]">خصم</span></span>;
}
export function ProductCard({ p, priority = false, sizes = "(min-width:1024px) 280px, (min-width:640px) 32vw, 48vw" }: { p: Card; priority?: boolean; sizes?: string }) {
  const off = p.status === "unavailable" ? "غير متاح" : p.stock < 1 ? "الكمية خلصت" : undefined;
  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-square overflow-hidden rounded-paper bg-wall transition-colors duration-300 group-hover:bg-month">
        {p.image && <Image src={p.image} alt="" fill sizes={sizes} priority={priority} className={`object-contain p-2 transition-transform duration-300 group-hover:scale-[1.04] ${off ? "opacity-45 grayscale" : ""}`} />}
        <DiscountTag percent={p.percent} className="absolute top-0 right-3" />
        {off && <span className="absolute inset-x-0 bottom-0 bg-ink py-1 text-center text-[13px] font-semibold text-white">{off}</span>}
      </div>
      <HeartButton productId={p.id} name={p.name} className="absolute top-2 left-2 z-10 grid size-10 place-items-center rounded-full bg-white/90 text-ink transition-transform hover:scale-110" />
      <div className="flex grow flex-col gap-1 pt-3">
        <h3 className="font-sans text-[15px] leading-6 font-semibold"><Link href={`/p/${p.slug}`} className="line-clamp-2 after:absolute after:inset-0 after:content-['']">{p.name}</Link></h3>
        <p className="min-h-5 text-[13px] leading-5 text-ink-soft">{p.unit || p.category}</p>
        <p className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1">
          <span className="text-[19px] font-extrabold">{p.priceVaries && <span className="text-[13px] font-medium">من </span>}{formatPrice(p.price)}</span>
          {p.percent > 0 && <s className="strike-price text-[14px] text-ink-soft"><span className="sr-only">بدل </span>{formatPrice(p.listPrice)}</s>}
        </p>
        {p.campaign && <p className="text-[12.5px] text-red">السعر ده لحد {formatDayMonth(p.campaign.endsAt)}</p>}
      </div>
      <div className="relative z-10 pt-2.5"><AddButton variantId={p.variantId} slug={p.slug} disabledText={off} hint={p.optionHint} /></div>
    </article>
  );
}
export function ProductGrid({ items, priority = 0, className = "" }: { items: Card[]; priority?: number; className?: string }) {
  return <ul className={`grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 ${className}`}>{items.map((p, i) => <li key={p.id}><ProductCard p={p} priority={i < priority} /></li>)}</ul>;
}
export function GridSkeleton({ n = 8 }: { n?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <li key={i}><div className="skeleton aspect-square" /><div className="skeleton mt-3 h-4 w-4/5" /><div className="skeleton mt-2 h-4 w-2/5" /><div className="skeleton mt-3 h-9" /></li>)}
    </ul>
  );
}
export function ListSkeleton() {
  return <div className="wrap py-10" role="status" aria-label="بيحمل"><div className="skeleton mb-8 h-12 w-64" /><GridSkeleton /></div>;
}
