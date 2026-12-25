import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { Crumbs } from "@/components/ui";
import { getUser } from "@/server/auth";
import { getCart } from "@/server/basket";
import { userOrders } from "@/server/orders";
import { enabledPayments } from "@/server/payments";
import { getSettings, getShippingRates } from "@/server/settings";
export const metadata: Metadata = { title: "إتمام الطلب", robots: { index: false } };
export default async function CheckoutPage() {
  const [cart, user, rates, s] = await Promise.all([getCart(), getUser(), getShippingRates(), getSettings()]);
  if (!cart.lines.length || cart.hasIssues) redirect("/cart");
  const last = user ? (await userOrders(user.id))[0] : undefined;
  return (
    <div className="wrap"><Crumbs items={[{ label: "السلة", href: "/cart" }, { label: "إتمام الطلب" }]} />
      <h1 className="text-[44px]">إتمام الطلب</h1>
      <p className="mb-8 text-ink-soft">{user ? `أهلًا ${user.name}، راجع بياناتك وأكد الطلب.` : <>تقدر تطلب من غير حساب. عندك حساب؟ <Link href="/login?next=/checkout" className="link">سجل دخولك</Link></>}</p>
      <CheckoutForm cart={cart} demo={s.demoMode} rates={rates.filter((r) => r.active).map((r) => ({ governorate: r.governorate, fee: r.fee }))} methods={enabledPayments().map(({ id, label, description }) => ({ id, label, description }))}
        defaults={{ name: user?.name ?? "", phone: user?.phone ?? "", email: user?.email ?? "", governorate: last?.governorate ?? "", city: last?.city ?? "", address: last?.address ?? "", landmark: last?.landmark ?? "" }} />
    </div>
  );
}
