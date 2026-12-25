import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Listing, type Params } from "@/components/listing";
import { Crumbs } from "@/components/ui";
import { descendantIds, flatten, getCategoryTree, pathTo } from "@/server/catalog";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Params> };
const find = async (slug: string) => { const tree = await getCategoryTree(), c = flatten(tree).find((x) => x.slug === slug); return { tree, c }; };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { c } = await find((await params).slug); return c ? { title: c.name, description: c.description || undefined } : {}; }

export default async function CategoryPage({ params, searchParams }: Props) {
  const { tree, c } = await find((await params).slug);
  if (!c) notFound();
  const path = pathTo(tree, c.id), dept = path[0], isDept = path.length === 1;
  const siblings = c.children.length ? c.children : path.length > 1 ? path[path.length - 2].children : [];
  return (
    <>
      <section style={{ background: dept.color }}>
        <div className="wrap relative overflow-hidden">
          <Crumbs items={path.map((p, i) => ({ label: p.name, href: i < path.length - 1 ? `/c/${p.slug}` : undefined }))} />
          <div className={`relative z-10 ${isDept ? "pt-4 pb-10 sm:pb-14" : "pb-7"} max-w-[62%] sm:max-w-[55%]`}><h1 className={isDept ? "text-[clamp(44px,6.5vw,84px)]" : "text-[clamp(36px,4.5vw,54px)]"}>{c.name}</h1>{c.description && <p className="mt-2 max-w-[48ch] text-[16px]">{c.description}</p>}</div>
          {isDept && dept.image && <div className="absolute bottom-0 left-0 h-[78%] w-[42%] sm:left-6 sm:h-[96%] sm:w-[34%]"><Image src={dept.image} alt="" fill priority sizes="420px" className="object-contain object-left-bottom" /></div>}
        </div>
      </section>
      <div className="wrap pt-6">
        {isDept && c.children.some((x) => x.children.length) ? (
          <div className="mb-8 grid gap-6 sm:grid-cols-3">{c.children.map((g) => <div key={g.id} className="border-t-2 border-ink pt-3"><h2 className="text-[26px]"><Link href={`/c/${g.slug}`} className="hover:underline">{g.name}</Link></h2><ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{g.children.map((s) => <li key={s.id}><Link href={`/c/${s.slug}`} className="text-ink-soft underline-offset-4 hover:text-ink hover:underline">{s.name}</Link></li>)}</ul></div>)}</div>
        ) : siblings.length > 0 && (
          <nav aria-label="تصنيفات" className="no-bar -mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0"><ul className="flex gap-2 sm:flex-wrap">{siblings.map((s) => <li key={s.id} className="shrink-0"><Link href={`/c/${s.slug}`} aria-current={s.id === c.id ? "page" : undefined} className={`btn btn-sm ${s.id === c.id ? "btn-ink" : "border-line hover:border-ink"}`}>{s.name}</Link></li>)}</ul></nav>
        )}
        <Listing base={{ categoryIds: descendantIds(c) }} sp={await searchParams} path={`/c/${c.slug}`} emptyTitle="مفيش منتجات هنا دلوقتي" />
      </div>
    </>
  );
}
