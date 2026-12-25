import Link from "next/link";
import { Empty } from "@/components/ui";
export default function NotFound() {
  return <main className="grid min-h-[70vh] place-items-center"><Empty page title="الصفحة دي مش موجودة" text="ممكن الرابط قديم أو المنتج اتشال. ارجع للرئيسية أو شوف عروض الشهر."><Link href="/" className="btn btn-ink">الرئيسية</Link><Link href="/deals" className="btn btn-line">عروض الشهر</Link></Empty></main>;
}
