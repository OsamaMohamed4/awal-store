import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Crumbs } from "@/components/ui";
import { getPages } from "@/server/settings";
type Props = { params: Promise<{ slug: string }> };
const find = async (p: Props["params"]) => { const { slug } = await p; return (await getPages()).find((x) => x.slug === slug); };
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: (await find(params))?.title }; }
/** المحتوى نص عادي بيتكتب من لوحة الإدارة: سطر بيبدأ بـ # يبقى عنوان، وسطر بيبدأ بـ - يبقى نقطة */
export default async function Page({ params }: Props) {
  const p = await find(params);
  if (!p) notFound();
  return (
    <div className="wrap max-w-3xl"><Crumbs items={[{ label: p.title }]} /><h1 className="mb-6 text-[44px]">{p.title}</h1>
      {p.body.split(/\n{2,}/).map((b, i) => { const lines = b.split("\n"); return b.startsWith("# ") ? <h2 key={i} className="mt-8 mb-2 text-[26px]">{b.slice(2)}</h2> : lines.every((l) => l.startsWith("- ")) ? <ul key={i} className="my-3 list-disc space-y-1.5 pr-5 leading-8">{lines.map((l) => <li key={l}>{l.slice(2)}</li>)}</ul> : <p key={i} className="prose-ar my-3">{b}</p>; })}
    </div>
  );
}
