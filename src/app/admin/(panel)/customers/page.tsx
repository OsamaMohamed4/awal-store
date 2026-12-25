import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/admin/shell";
import { formatDate } from "@/lib/dates";
import { formatPrice } from "@/lib/format";
import { adminCustomers } from "@/server/admin";
import { requireAdmin } from "@/server/auth";
export const metadata: Metadata = { title: "العملاء" };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const { q } = await searchParams, list = await adminCustomers(q);
  return (
    <>
      <PageHead title="العملاء" text="أصحاب الحسابات، والزوار اللي طلبوا من غير حساب (مجمعين برقم الموبايل)."><form className="flex gap-2"><input name="q" defaultValue={q} placeholder="الاسم أو الموبايل" aria-label="بحث في العملاء" className="field w-60" /><button className="btn btn-line">بحث</button></form></PageHead>
      <div className="panel relative overflow-x-auto">{list.length ? <table className="w-full min-w-[680px] text-right"><thead><tr className="text-[13.5px] text-ink-soft">{["العميل", "الموبايل", "الطلبات", "إجمالي اللي اتسلم", "آخر نشاط"].map((h) => <th key={h} scope="col" className="p-3 font-medium">{h}</th>)}</tr></thead><tbody>{list.slice(0, 200).map((c) => <tr key={c.key} className="relative border-t border-line hover:bg-wall"><td className="p-3 font-semibold"><Link href={`/admin/customers/${c.key}`} className="after:absolute after:inset-0">{c.name}</Link><span className="block text-[13px] font-normal text-ink-soft">{c.registered ? "صاحب حساب" : "زائر"}{c.email && `، ${c.email}`}</span></td><td className="p-3" dir="ltr">{c.phone || "-"}</td><td className="p-3">{c.orders}</td><td className="p-3">{formatPrice(c.spent)}</td><td className="p-3 text-[14px]">{c.last ? formatDate(c.last) : "-"}</td></tr>)}</tbody></table> : <p className="p-10 text-center text-ink-soft">{q ? "مفيش عميل بالبيانات دي." : "لسه مافيش عملاء."}</p>}</div>
    </>
  );
}
