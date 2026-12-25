import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";
import { Crumbs } from "@/components/ui";
import { getCart } from "@/server/basket";
export const metadata: Metadata = { title: "سلة المشتريات", robots: { index: false } };
export default async function CartPage() { return <div className="wrap"><Crumbs items={[{ label: "السلة" }]} /><CartView initial={await getCart()} /></div>; }
