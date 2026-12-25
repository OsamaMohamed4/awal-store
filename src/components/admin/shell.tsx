"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ExternalLink, LayoutDashboard, Menu, Package, Settings, Shapes, ShoppingBag, Users, X } from "lucide-react";
import { LogoutButton } from "../auth-forms";
import { Logo } from "../logo";

const NAV = [
  ["/admin", "الرئيسية", LayoutDashboard], ["/admin/orders", "الطلبات", ShoppingBag], ["/admin/products", "المنتجات", Package], ["/admin/campaigns", "الحملات", CalendarDays],
  ["/admin/categories", "الأقسام", Shapes], ["/admin/customers", "العملاء", Users], ["/admin/settings", "الإعدادات", Settings],
] as const;
export function AdminShell({ name, pending, children }: { name: string; pending: number; children: ReactNode }) {
  const path = usePathname(), [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <div className="min-h-dvh bg-wall lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="no-print bg-ink text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="flex items-center justify-between p-4 lg:px-5 lg:py-6"><Link href="/admin" aria-label="الرئيسية"><Logo light className="h-9" /></Link><button className="grid size-11 place-items-center lg:hidden" aria-expanded={open} aria-label="قائمة الإدارة" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button></div>
        <nav aria-label="الإدارة" className={`${open ? "block" : "hidden"} pb-3 lg:block lg:grow`}>
          <ul>{NAV.map(([href, label, Icon]) => { const on = href === "/admin" ? path === href : path.startsWith(href); return <li key={href}><Link href={href} aria-current={on ? "page" : undefined} className={`flex items-center gap-3 border-r-4 px-5 py-2.5 font-medium ${on ? "border-month bg-white/12" : "border-transparent hover:bg-white/8"}`}><Icon size={19} />{label}{href === "/admin/orders" && pending > 0 && <span className="mr-auto rounded-full bg-red px-2 text-[12px] font-bold" title="طلبات في انتظار التأكيد">{pending}</span>}</Link></li>; })}</ul>
        </nav>
        <div className={`${open ? "block" : "hidden"} space-y-2 border-t border-white/20 p-5 text-[14px] lg:block`}><p className="text-white/75">{name}</p><Link href="/" className="flex items-center gap-2 hover:underline"><ExternalLink size={16} /> افتح المتجر</Link><LogoutButton to="/admin/login" className="font-medium hover:underline" /></div>
      </aside>
      <main className="min-w-0 p-4 sm:p-7 lg:p-9">{children}</main>
    </div>
  );
}
export function PageHead({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-[34px]">{title}</h1>{text && <p className="text-ink-soft">{text}</p>}</div>{children && <div className="no-print flex flex-wrap gap-2">{children}</div>}</div>;
}
