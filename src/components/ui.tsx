import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="مسار الصفحة" className="py-4 text-[13px] text-ink-soft">
      <ol className="flex flex-wrap items-center gap-1">
        <li><Link href="/" className="hover:text-ink hover:underline">الرئيسية</Link></li>
        {items.map((i) => <li key={i.label} className="flex items-center gap-1"><ChevronLeft size={14} aria-hidden="true" />{i.href ? <Link href={i.href} className="hover:text-ink hover:underline">{i.label}</Link> : <span aria-current="page" className="font-semibold text-ink">{i.label}</span>}</li>)}
      </ol>
    </nav>
  );
}
/** حالة فاضية: ورقة نتيجة بيضا */
export function Empty({ title, text, children, page }: { title: string; text: string; children?: ReactNode; page?: boolean }) {
  const H = page ? "h1" : "h2";
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center">
      <svg viewBox="0 0 120 120" className="mb-5 w-28" aria-hidden="true"><path d="M16 18h88v70l-22 20H16z" fill="var(--color-wall)" /><path d="M16 18h88v18H16z" fill="var(--color-ink)" /><path d="M82 108V94a6 6 0 0 1 6-6h16z" fill="var(--color-month)" /><path d="M36 54h48M36 68h34" stroke="var(--color-line)" strokeWidth="6" strokeLinecap="round" /><rect x="34" y="10" width="8" height="18" rx="4" fill="var(--color-month)" stroke="var(--color-ink)" strokeWidth="3" /><rect x="78" y="10" width="8" height="18" rx="4" fill="var(--color-month)" stroke="var(--color-ink)" strokeWidth="3" /></svg>
      <H className="text-[28px]">{title}</H><p className="mt-2 text-ink-soft">{text}</p>
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
export function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages < 2) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav aria-label="صفحات النتائج" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && <Link className="btn btn-sm btn-line" href={href(page - 1)}>السابق</Link>}
      {nums.map((n, i) => <span key={n} className="flex items-center gap-2">{i > 0 && n - nums[i - 1] > 1 && <span aria-hidden="true">…</span>}<Link href={href(n)} aria-current={n === page ? "page" : undefined} className={`btn btn-sm min-w-10 ${n === page ? "btn-ink" : "btn-ghost"}`}>{n}</Link></span>)}
      {page < pages && <Link className="btn btn-sm btn-line" href={href(page + 1)}>التالي</Link>}
    </nav>
  );
}
