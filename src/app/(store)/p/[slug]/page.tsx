import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/product-card";
import { ProductView } from "@/components/product-view";
import { Crumbs } from "@/components/ui";
import { formatDayMonth } from "@/lib/dates";
import { getCategoryTree, getProduct, listProducts, pathTo } from "@/server/catalog";
import { getSettings } from "@/server/settings";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  return p ? { title: p.name, description: p.description.slice(0, 160), openGraph: { images: p.images[0] ? [p.images[0].url] : undefined } } : {};
}
export default async function ProductPage({ params }: Props) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const [tree, settings, same] = await Promise.all([getCategoryTree(), getSettings(), listProducts({ categoryIds: [p.categoryId], exclude: p.id, perPage: 4 })]);
  const path = pathTo(tree, p.categoryId), parent = path.at(-2);
  let similar = same.items;
  if (similar.length < 4 && parent) {
    const more = await listProducts({ categoryIds: parent.children.map((c) => c.id), exclude: p.id, perPage: 8 });
    similar = [...similar, ...more.items.filter((m) => !similar.some((s) => s.id === m.id))].slice(0, 4);
  }
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, sku: p.variants[0]?.sku, image: p.images.map((i) => i.url), offers: { "@type": "Offer", priceCurrency: "EGP", price: (p.variants[0]?.price ?? p.basePrice) / 100, availability: `https://schema.org/${p.status === "published" && p.variants.some((v) => v.stock > 0) ? "InStock" : "OutOfStock"}` } };
  return (
    <div className="wrap">
      {!settings.demoMode && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />}
      <Crumbs items={[...path.map((c) => ({ label: c.name, href: `/c/${c.slug}` })), { label: p.name }]} />
      <ProductView demo={settings.demoMode && p.isDemo} campaignNote={p.campaign ? `السعر ده لحد ${formatDayMonth(p.campaign.endsAt)}` : ""}
        p={{ id: p.id, name: p.name, unit: p.unit, status: p.status, percent: p.percent, variants: p.variants, images: p.images, campaign: p.campaign }}>
        {p.description && <section className="mt-8"><h2 className="text-[26px]">الوصف</h2><p className="prose-ar mt-1.5">{p.description}</p></section>}
        {p.specs.length > 0 && <section className="mt-8"><h2 className="mb-2 text-[26px]">المواصفات</h2><table className="w-full text-[14.5px]"><tbody>{p.specs.map((s) => <tr key={s.label} className="border-b border-line odd:bg-wall/60"><th scope="row" className="w-[38%] px-3 py-2.5 text-right font-semibold">{s.label}</th><td className="px-3 py-2.5" dir="auto">{s.value}</td></tr>)}</tbody></table></section>}
      </ProductView>
      {similar.length > 0 && <section className="pt-20" aria-label="منتجات مشابهة"><h2 className="mb-6 text-[34px]">منتجات مشابهة</h2><ProductGrid items={similar} /></section>}
    </div>
  );
}
