import type { Metadata } from "next";
import Link from "next/link";
import { ProductGrid } from "@/components/product-card";
import { Crumbs, Empty } from "@/components/ui";
import { getUser } from "@/server/auth";
import { getWishlist } from "@/server/basket";
export const metadata: Metadata = { title: "المفضلة" };
export default async function Wishlist() {
  const [items, user] = await Promise.all([getWishlist(), getUser()]);
  return (
    <div className="wrap"><Crumbs items={[{ label: "المفضلة" }]} />
      {items.length ? <><h1 className="text-[44px]">المفضلة</h1>{!user && <p className="mb-6 text-ink-soft">محفوظة على الجهاز ده. <Link href="/login?next=/wishlist" className="link">سجل دخولك</Link> عشان تلاقيها على أي جهاز.</p>}<ProductGrid items={items} className="mt-6" /></>
        : <Empty page title="المفضلة فاضية" text="دوس على القلب جنب أي منتج عشان تحفظه هنا وترجعله بعدين."><Link href="/deals" className="btn btn-ink">عروض الشهر</Link></Empty>}
    </div>
  );
}
