import Link from "next/link";
import type { Order } from "@/server/orders";
import type { OrderStatus } from "@/db/schema";
import { formatDate } from "@/lib/dates";
import { formatPrice } from "@/lib/format";
import { STATUS_LABEL } from "@/lib/order-status";
import { Empty } from "./ui";

const TONE: Record<OrderStatus, string> = { pending: "bg-[#FFE08A]", confirmed: "bg-[#BFE3FF]", processing: "bg-[#D9CCFF]", shipped: "bg-[#FFC9A8]", delivered: "bg-[#B9EBD3]", cancelled: "bg-line" };
export const StatusBadge = ({ status }: { status: OrderStatus }) => <span className={`inline-block rounded-paper px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap text-ink ${TONE[status]}`}>{STATUS_LABEL[status]}</span>;
export function OrdersList({ orders }: { orders: Order[] }) {
  if (!orders.length) return <Empty title="لسه مافيش طلبات" text="أول ما تطلب هتلاقي طلبك هنا وتتابعه خطوة بخطوة."><Link href="/deals" className="btn btn-ink">عروض الشهر</Link></Empty>;
  return <ul className="divide-y divide-line border-y border-line">{orders.map((o) => <li key={o.id}><Link href={`/orders/${o.number}`} className="flex flex-wrap items-center gap-x-6 gap-y-1 px-2 py-4 hover:bg-wall"><b dir="ltr">{o.number}</b><span className="text-[14px] text-ink-soft">{formatDate(o.createdAt)}</span><StatusBadge status={o.status} /><b className="mr-auto">{formatPrice(o.total)}</b></Link></li>)}</ul>;
}
