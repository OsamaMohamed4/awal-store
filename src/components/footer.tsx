import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone, Clock } from "lucide-react";
import type { CategoryNode } from "@/server/catalog";
import type { StoreSettings } from "@/server/settings";
import { toWhatsApp } from "@/lib/egypt";
import { Logo } from "./logo";

export function Footer({ tree, s, pages }: { tree: CategoryNode[]; s: StoreSettings; pages: { slug: string; title: string }[] }) {
  const social = [["فيسبوك", s.facebook], ["إنستجرام", s.instagram], ["تيك توك", s.tiktok]].filter(([, u]) => u);
  const contact = [
    s.phone && { icon: Phone, text: s.phone, href: `tel:${s.phone}` }, s.whatsapp && { icon: MessageCircle, text: `واتساب ${s.whatsapp}`, href: `https://wa.me/${toWhatsApp(s.whatsapp)}` },
    s.email && { icon: Mail, text: s.email, href: `mailto:${s.email}` }, s.address && { icon: MapPin, text: s.address }, s.hours && { icon: Clock, text: s.hours },
  ].filter(Boolean) as { icon: typeof Phone; text: string; href?: string }[];
  return (
    <footer className="no-print mt-20 bg-ink text-white">
      <div className="wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
        <div><Logo light className="h-12" /><p className="mt-4 max-w-[34ch] text-white/80">لبس وبقالة وأجهزة وإكسسوارات في سلة واحدة، وكل أول شهر عروض جديدة على كل ده.</p>
          {s.demoMode && <p className="mt-4 max-w-[38ch] border-r-4 border-month pr-3 text-[13px] text-white/80">المتجر لسه في مرحلة التجربة. المنتجات والأسعار المعروضة بيانات تجريبية، ومفيش بيع فعلي دلوقتي.</p>}
        </div>
        <nav aria-label="أقسام المتجر"><h2 className="mb-3 text-[22px]">الأقسام</h2><ul className="space-y-2 text-white/85"><li><Link href="/deals" className="hover:underline">عروض الشهر</Link></li>{tree.map((d) => <li key={d.id}><Link href={`/c/${d.slug}`} className="hover:underline">{d.name}</Link></li>)}<li><Link href="/products" className="hover:underline">كل المنتجات</Link></li></ul></nav>
        <nav aria-label="خدمة العملاء"><h2 className="mb-3 text-[22px]">خدمة العملاء</h2><ul className="space-y-2 text-white/85"><li><Link href="/track" className="hover:underline">تتبع طلبك</Link></li>{pages.map((p) => <li key={p.slug}><Link href={`/pages/${p.slug}`} className="hover:underline">{p.title}</Link></li>)}</ul></nav>
        <div><h2 className="mb-3 text-[22px]">كلمنا</h2>
          {contact.length ? <ul className="space-y-2.5 text-white/85">{contact.map((c) => <li key={c.text} className="flex items-start gap-2.5"><c.icon size={18} className="mt-1 shrink-0" />{c.href ? <a href={c.href} className="hover:underline" dir="auto">{c.text}</a> : c.text}</li>)}</ul> : <p className="text-white/80">بيانات التواصل هتتضاف هنا قبل الافتتاح.</p>}
          {social.length > 0 && <ul className="mt-5 flex flex-wrap gap-2">{social.map(([n, u]) => <li key={n}><a href={u} target="_blank" rel="noopener noreferrer" className="btn btn-sm border-white/60 hover:bg-white hover:text-ink">{n}</a></li>)}</ul>}
        </div>
      </div>
      <p className="wrap border-t border-white/20 py-5 text-[13px] text-white/75">كل الأسعار بالجنيه المصري. الدفع عند الاستلام.</p>
    </footer>
  );
}
