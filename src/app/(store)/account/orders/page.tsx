import type { Metadata } from "next";
import { OrdersList } from "@/components/orders";
import { Crumbs } from "@/components/ui";
import { requireCustomer } from "@/server/auth";
import { userOrders } from "@/server/orders";
export const metadata: Metadata = { title: "طلباتي" };
export default async function Page() { const u = await requireCustomer("/account/orders"); return <div className="wrap max-w-4xl"><Crumbs items={[{ label: "حسابي", href: "/account" }, { label: "طلباتي" }]} /><h1 className="mb-6 text-[44px]">طلباتي</h1><OrdersList orders={await userOrders(u.id)} /></div>; }
