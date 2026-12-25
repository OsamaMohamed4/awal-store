import Image from "next/image";
import Link from "next/link";
import { CalendarSheet, MonthStrip } from "@/components/month-strip";
import { ProductCard, ProductGrid } from "@/components/product-card";
import { countDays, formatPrice } from "@/lib/format";
import { daysLeft, formatDayMonth } from "@/lib/dates";
import { campaignProductIds, getActiveCampaigns, getCards, getCategoryTree, listProducts, type CategoryNode } from "@/server/catalog";

function Head({ title, text, href, link }: { title: string; text?: string; href: string; link: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div><h2 className="text-[34px] sm:text-[42px]">{title}</h2>{text && <p className="text-ink-soft">{text}</p>}</div>
      <Link href={href} className="link pb-1">{link}</Link>
    </div>
  );
}
function Department({ d, className, big }: { d: CategoryNode; className: string; big?: boolean }) {
  return (
    <div className={`group relative isolate overflow-hidden rounded-paper ${className}`} style={{ background: d.color }}>
      {d.image && <div className={`absolute -z-10 transition-transform duration-500 group-hover:scale-105 ${big ? "bottom-3 left-3 h-[64%] w-[94%] lg:h-[66%]" : "bottom-3 left-3 h-[62%] w-[64%] sm:h-[78%] sm:w-[56%]"}`}><Image src={d.image} alt="" fill sizes="(min-width:1024px) 480px, 90vw" className="object-contain object-left-bottom" /></div>}
      <div className="p-5 sm:p-7">
        <h3 className={big ? "text-[40px] sm:text-[52px]" : "text-[32px] sm:text-[36px]"}><Link href={`/c/${d.slug}`} className="after:absolute after:inset-0 after:content-['']">{d.name}</Link></h3>
        <ul className="relative z-10 mt-2 flex w-fit max-w-[46%] flex-col items-start gap-0.5 max-sm:hidden">
          {d.children.slice(0, big ? 5 : 4).map((c) => <li key={c.id}><Link href={`/c/${c.slug}`} className="font-medium underline-offset-4 hover:underline">{c.name}</Link></li>)}
        </ul>
      </div>
    </div>
  );
}

export default async function Home() {
  const now = Date.now();
  const [camps, tree] = await Promise.all([getActiveCampaigns(), getCategoryTree()]);
  const c = camps[0];
  const [deals, featured, best, fresh] = await Promise.all([
    c ? campaignProductIds(c.id).then((ids) => getCards(ids)) : [], listProducts({ featured: true, perPage: 4 }), listProducts({ deals: true, sort: "discount", perPage: 10 }), listProducts({ sort: "newest", perPage: 8 }),
  ]);
  const top = Math.max(0, ...deals.map((d) => d.percent)), left = c ? daysLeft(c.endsAt, now) : 0;
  return (
    <>
      <section className="overflow-hidden bg-month">
        <div className="wrap grid items-center gap-x-6 lg:grid-cols-[1.02fr_1fr]">
          <div className="relative z-10 pt-9 lg:py-16">
            <h1 className="text-[clamp(46px,7vw,92px)] leading-[1.02]">كل شهر.. عروض جديدة وفرص أوفر!</h1>
            <p className="mt-4 max-w-[46ch] text-[17px] leading-8 sm:text-[19px]">
              {c ? <>{c.headline || c.name}. {top > 0 && <>خصم لحد <b>{top}%</b> على {deals.length} منتج، </>}والأسعار دي لحد {formatDayMonth(c.endsAt)}.</> : "لبس وبقالة وأجهزة وإكسسوارات في سلة واحدة. عروض الشهر الجاي بتتجهز."}
            </p>
            <div className="mt-7 flex flex-wrap gap-3"><Link href="/deals" className="btn btn-ink min-h-13 px-8 text-[17px]">اكتشف عروض الشهر</Link><Link href="/products" className="btn min-h-13 border-ink px-6 text-[17px] hover:bg-ink hover:text-white">كل المنتجات</Link></div>
          </div>
          <div className="relative mx-auto h-[300px] w-full max-w-[620px] xs:h-[360px] sm:h-[460px] lg:h-[540px]">
            <CalendarSheet now={now} className="absolute top-6 -left-[1%] w-[40%] -rotate-[4deg] lg:top-9" />
            <Image src="/brand/hero.webp" alt="شنطة تسوق فيها بقالة، وجنبها سماعات وكوتشي وموبايل" fill priority sizes="(min-width:1024px) 620px, 100vw" className="origin-bottom-right scale-[.94] object-contain object-bottom lg:translate-x-6" />
          </div>
        </div>
        {c && <div className="border-t-2 border-ink"><div className="wrap flex flex-col lg:flex-row lg:items-center"><p className="shrink-0 pt-2.5 pb-1 font-display text-[22px] leading-none lg:py-0 lg:pt-1 lg:pl-6">{left === 1 ? "النهارده آخر يوم" : `باقي ${countDays(left)}`}</p><div className="min-w-0 grow"><MonthStrip c={c} now={now} /></div></div></div>}
      </section>

      <section className="wrap pt-14" aria-label="عروض الشهر">
        {c ? (
          <>
            <Head title="عروض الشهر" text={`${c.name}، من ${formatDayMonth(c.startsAt)} لـ ${formatDayMonth(c.endsAt)}`} href="/deals" link={`كل العروض (${deals.length})`} />
            <ProductGrid items={deals.slice(0, 8)} />
          </>
        ) : <div className="rounded-paper bg-wall p-8"><h2 className="text-[34px]">عروض الشهر الجاي بتتجهز</h2><p className="mt-1 text-ink-soft">مفيش حملة شغالة دلوقتي. لحد ما تنزل، شوف كل المنتجات.</p><Link href="/products" className="btn btn-ink mt-5">كل المنتجات</Link></div>}
      </section>

      <section className="wrap pt-20" aria-label="الأقسام">
        <h2 className="mb-6 text-[34px] sm:text-[42px]">اتسوق حسب القسم</h2>
        <div className="grid gap-4 lg:grid-cols-12 lg:grid-rows-[300px_300px]">
          {tree[0] && <Department d={tree[0]} big className="min-h-[330px] lg:col-span-5 lg:row-span-2" />}
          {tree[1] && <Department d={tree[1]} className="min-h-[230px] lg:col-span-7" />}
          {tree[2] && <Department d={tree[2]} className="min-h-[230px] lg:col-span-4" />}
          {tree[3] && <Department d={tree[3]} className="min-h-[230px] lg:col-span-3" />}
          {tree.slice(4).map((d) => <Department key={d.id} d={d} className="min-h-[230px] lg:col-span-6" />)}
        </div>
      </section>

      {best.items.length > 0 && (
        <section className="mt-20 bg-wall py-14" aria-label="أعلى الخصومات">
          <div className="wrap"><Head title="أعلى الخصومات" text="مترتبة من الأكبر للأصغر" href="/products?deals=1&sort=discount" link="كل اللي عليه خصم" /></div>
          <ul className="wrap no-bar flex scroll-px-4 snap-x gap-4 overflow-x-auto pb-3 sm:scroll-px-6 sm:gap-5">
            {best.items.map((p) => (
              <li key={p.id} className="relative flex w-[270px] shrink-0 snap-start flex-col rounded-paper bg-white p-4 sm:w-[300px]">
                <div className="flex items-start justify-between"><p className="font-display text-[62px] leading-[.95] text-red">{p.percent}<span className="text-[34px]">%</span></p><div className="relative size-36 shrink-0">{p.image && <Image src={p.image} alt="" fill sizes="144px" className="object-contain" />}</div></div>
                <h3 className="mt-2 font-sans text-[15px] leading-6 font-semibold"><Link href={`/p/${p.slug}`} className="line-clamp-2 after:absolute after:inset-0 after:content-['']">{p.name}</Link></h3>
                <p className="mt-auto pt-2"><b className="text-[19px]">{formatPrice(p.price)}</b> <s className="strike-price text-[14px] text-ink-soft">{formatPrice(p.listPrice)}</s></p>
                <p className="text-[13px] font-medium text-ok">هتوفر {formatPrice(p.listPrice - p.price)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {featured.items.length > 0 && <section className="wrap pt-20" aria-label="منتجات مميزة"><Head title="منتجات مميزة" text="مختارة من الأقسام الأربعة" href="/products" link="كل المنتجات" /><ProductGrid items={featured.items} /></section>}

      <section className="wrap pt-20" aria-label="وصل جديد">
        <Head title="وصل جديد" href="/products?sort=newest" link="الأحدث كله" />
        <ul className="no-bar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">{fresh.items.map((p) => <li key={p.id} className="w-[46vw] max-w-[230px] shrink-0 snap-start"><ProductCard p={p} sizes="230px" /></li>)}</ul>
      </section>
    </>
  );
}
