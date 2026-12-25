"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { ChevronDown, Heart, LogIn, Menu, Search, ShoppingCart, User, X } from "lucide-react";
import type { Card, CategoryNode } from "@/server/catalog";
import { api } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { Logo } from "./logo";
import { useStore } from "./store-provider";

type Suggest = { products: Card[]; categories: { slug: string; name: string }[]; total: number };

function SearchBox() {
  const router = useRouter(), path = usePathname(), box = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState(""), [open, setOpen] = useState(false), [res, setRes] = useState<Suggest | null>(null);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (q.trim().length < 2) { setRes(null); return; }
    const c = new AbortController();
    const t = setTimeout(() => api<Suggest>(`/api/search?q=${encodeURIComponent(q)}`, { signal: c.signal }).then(setRes).catch(() => {}), 200);
    return () => { clearTimeout(t); c.abort(); };
  }, [q]);
  useEffect(() => {
    const f = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", f); return () => document.removeEventListener("pointerdown", f);
  }, []);
  const show = open && !!res;
  return (
    <div ref={box} className="relative w-full" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <form role="search" action="/search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { setOpen(false); router.push(`/search?q=${encodeURIComponent(q.trim())}`); } }} className="flex h-12 overflow-hidden rounded-ctl border-2 border-ink bg-white focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-month">
        <input name="q" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} autoComplete="off" enterKeyHint="search" placeholder="دور على منتج أو قسم" aria-label="البحث في المتجر" className="w-full min-w-0 px-4 text-[15px] outline-none placeholder:text-ink-soft" />
        <button className="grid w-14 shrink-0 place-items-center bg-ink text-white" aria-label="بحث"><Search size={21} /></button>
      </form>
      {show && (
        <div className="absolute inset-x-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-paper border border-line bg-white shadow-paper">
          {!res.products.length && !res.categories.length && <p className="p-4 text-ink-soft">مفيش نتيجة لـ &quot;{q}&quot;. جرب كلمة أقصر.</p>}
          {res.categories.map((c) => <Link key={c.slug} href={`/c/${c.slug}`} className="block border-b border-line px-4 py-2.5 hover:bg-wall">قسم <b>{c.name}</b></Link>)}
          {res.products.map((p) => (
            <Link key={p.id} href={`/p/${p.slug}`} className="flex items-center gap-3 px-3 py-2 hover:bg-wall">
              <span className="relative size-12 shrink-0 rounded-paper bg-wall">{p.image && <Image src={p.image} alt="" fill sizes="48px" className="object-contain" />}</span>
              <span className="grow text-[14px] leading-5">{p.name}</span><b className="shrink-0 text-[14px]">{formatPrice(p.price)}</b>
            </Link>
          ))}
          {res.total > 5 && <Link href={`/search?q=${encodeURIComponent(q.trim())}`} className="block border-t border-line px-4 py-3 text-center font-semibold hover:bg-wall">شوف كل النتائج ({res.total})</Link>}
        </div>
      )}
    </div>
  );
}

function IconLink({ href, label, badge, children, className = "" }: { href: string; label: string; badge?: number; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={`relative flex min-w-11 flex-col items-center gap-0.5 rounded-ctl px-2 py-1.5 text-[12px] font-medium hover:bg-wall ${className}`}>
      <span className="relative">{children}{!!badge && <span className="absolute -top-2 -left-2.5 grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 text-[11px] font-bold text-white">{badge > 99 ? "99+" : badge}</span>}</span>
      <span className="max-lg:sr-only">{label}</span>{!!badge && <span className="sr-only">({badge})</span>}
    </Link>
  );
}

export function Header({ tree, user, demo }: { tree: CategoryNode[]; user: { name: string; role: string } | null; demo: boolean }) {
  const { count, saved } = useStore(), path = usePathname(), dlg = useRef<HTMLDialogElement>(null);
  const [mega, setMega] = useState<string | null>(null);
  useEffect(() => { dlg.current?.close(); setMega(null); }, [path]);
  const current = tree.find((d) => d.slug === mega);
  return (
    <header className="no-print relative z-40 border-b-2 border-ink bg-white" onMouseLeave={() => setMega(null)}>
      {demo && <p className="bg-ink px-4 py-1.5 text-center text-[13px] leading-5 text-white">المتجر في مرحلة التجربة: المنتجات والأسعار للعرض بس، والطلبات مش بتتشحن.</p>}
      <div className="wrap flex flex-wrap items-center gap-x-3 gap-y-3 py-3 lg:flex-nowrap lg:gap-x-8">
        <button className="-mr-2 grid size-11 place-items-center rounded-ctl hover:bg-wall lg:hidden" aria-label="افتح القائمة" onClick={() => dlg.current?.showModal()}><Menu size={25} /></button>
        <Link href="/" aria-label="أول الشهر، الصفحة الرئيسية" className="shrink-0"><Logo className="h-10 lg:h-13" /></Link>
        <div className="order-last w-full lg:order-none"><SearchBox /></div>
        <div className="mr-auto flex items-center lg:mr-0 lg:gap-1">
          {user ? <IconLink href={user.role === "admin" ? "/admin" : "/account"} label={user.role === "admin" ? "الإدارة" : "حسابي"}><User size={23} /></IconLink> : <IconLink href="/login" label="دخول"><LogIn size={23} className="-scale-x-100" /></IconLink>}
          <IconLink href="/wishlist" label="المفضلة" badge={saved.size}><Heart size={23} /></IconLink>
          <IconLink href="/cart" label="السلة" badge={count}><ShoppingCart size={23} className="-scale-x-100" /></IconLink>
        </div>
      </div>
      <nav aria-label="الأقسام" className="hidden lg:block">
        <ul className="wrap flex items-stretch gap-1">
          <li><Link href="/deals" onMouseEnter={() => setMega(null)} className="flex h-11 items-center rounded-t-paper bg-month px-5 font-display text-[20px] leading-none pt-1 hover:bg-ink hover:text-white">عروض الشهر</Link></li>
          {tree.map((d) => (
            <li key={d.id} className="flex" onMouseEnter={() => setMega(d.slug)}>
              <Link href={`/c/${d.slug}`} aria-current={path === `/c/${d.slug}` ? "page" : undefined} className={`flex h-11 items-center border-b-4 pr-4 pl-1 font-semibold ${mega === d.slug || path === `/c/${d.slug}` ? "border-ink" : "border-transparent"}`}>{d.name}</Link>
              <button aria-expanded={mega === d.slug} aria-label={`تصنيفات ${d.name}`} onClick={() => setMega(mega === d.slug ? null : d.slug)} className={`flex h-11 items-center border-b-4 pl-3 ${mega === d.slug || path === `/c/${d.slug}` ? "border-ink" : "border-transparent"}`}><ChevronDown size={16} /></button>
            </li>
          ))}
          <li><Link href="/products" onMouseEnter={() => setMega(null)} className="flex h-11 items-center border-b-4 border-transparent px-4 font-semibold hover:underline">كل المنتجات</Link></li>
          <li className="mr-auto"><Link href="/track" onMouseEnter={() => setMega(null)} className="flex h-11 items-center border-b-4 border-transparent px-2 text-ink-soft hover:text-ink hover:underline">تتبع طلبك</Link></li>
        </ul>
        {current && (
          <div className="absolute inset-x-0 top-full border-y-2 border-ink bg-white shadow-paper">
            <div className={`wrap grid gap-x-8 gap-y-6 py-7 ${current.children.some((c) => c.children.length) ? "grid-cols-4" : "grid-cols-5"}`}>
              {current.children.map((c) => c.children.length ? (
                <div key={c.id}><Link href={`/c/${c.slug}`} className="font-display text-[22px] hover:underline">{c.name}</Link><ul className="mt-2 space-y-1">{c.children.map((s) => <li key={s.id}><Link href={`/c/${s.slug}`} className="text-ink-soft hover:text-ink hover:underline">{s.name}</Link></li>)}</ul></div>
              ) : <Link key={c.id} href={`/c/${c.slug}`} className="font-semibold hover:underline">{c.name}</Link>)}
            </div>
          </div>
        )}
      </nav>
      <dialog ref={dlg} onClick={(e) => e.target === dlg.current && dlg.current?.close()} aria-label="القائمة" className="m-0 mr-0 ml-auto h-dvh max-h-none w-[min(88vw,360px)] max-w-none overflow-y-auto bg-white p-0 text-ink backdrop:bg-ink/60">
        <div className="flex items-center justify-between border-b-2 border-ink p-4"><Logo className="h-9" /><button onClick={() => dlg.current?.close()} aria-label="إغلاق القائمة" className="grid size-11 place-items-center"><X size={24} /></button></div>
        <Link href="/deals" className="block bg-month px-5 pt-4 pb-3 font-display text-[24px] leading-none">عروض الشهر</Link>
        {tree.map((d) => (
          <details key={d.id} className="group border-b border-line">
            <summary className="flex items-center justify-between px-5 py-3.5 font-semibold [&::-webkit-details-marker]:hidden">{d.name}<ChevronDown size={18} className="transition-transform group-open:rotate-180" /></summary>
            <ul className="pb-3">
              <li><Link href={`/c/${d.slug}`} className="block px-7 py-2 font-semibold">كل {d.name}</Link></li>
              {d.children.map((c) => <li key={c.id}><Link href={`/c/${c.slug}`} className="block px-7 py-2">{c.name}</Link></li>)}
            </ul>
          </details>
        ))}
        <ul className="py-2">{[["/products", "كل المنتجات"], ["/wishlist", "المفضلة"], ["/track", "تتبع طلبك"], user ? ["/account", "حسابي"] : ["/login", "دخول أو حساب جديد"]].map(([h, l]) => <li key={h}><Link href={h} className="block px-5 py-2.5 font-medium">{l}</Link></li>)}</ul>
      </dialog>
    </header>
  );
}
