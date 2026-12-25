import type { Metadata } from "next";
import Link from "next/link";
import { LogoutButton, PasswordForm, ProfileForm } from "@/components/auth-forms";
import { OrdersList } from "@/components/orders";
import { Crumbs } from "@/components/ui";
import { requireCustomer } from "@/server/auth";
import { userOrders } from "@/server/orders";
export const metadata: Metadata = { title: "حسابي" };
export default async function Account() {
  const u = await requireCustomer("/account"), orders = await userOrders(u.id);
  return (
    <div className="wrap max-w-4xl"><Crumbs items={[{ label: "حسابي" }]} />
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-[44px]">أهلًا {u.name.split(" ")[0]}</h1><LogoutButton /></div>
      <section className="mt-8"><div className="mb-3 flex items-end justify-between"><h2 className="text-[28px]">آخر الطلبات</h2>{orders.length > 3 && <Link href="/account/orders" className="link">كل الطلبات ({orders.length})</Link>}</div><OrdersList orders={orders.slice(0, 3)} /></section>
      <section className="mt-12"><h2 className="mb-4 text-[28px]">بياناتك</h2><ProfileForm user={{ name: u.name, phone: u.phone ?? "", email: u.email ?? "" }} /></section>
      <section className="mt-12"><h2 className="mb-4 text-[28px]">كلمة السر</h2><PasswordForm /></section>
    </div>
  );
}
