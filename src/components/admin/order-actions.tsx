"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { OrderStatus } from "@/db/schema";
import { api } from "@/lib/api";
import { NEXT_STATUS } from "@/lib/order-status";
import { FormError, useForm } from "../form";
import { useToast } from "../toast";

const DO: Record<OrderStatus, string> = { pending: "", confirmed: "أكد الطلب", processing: "ابدأ التجهيز", shipped: "خرج للشحن", delivered: "اتسلم للعميل", cancelled: "إلغاء الطلب" };
export function OrderActions({ id, status }: { id: string; status: OrderStatus }) {
  const f = useForm(), toast = useToast(), router = useRouter(), [note, setNote] = useState(""), next = NEXT_STATUS[status];
  if (!next.length) return <p className="text-ink-soft">الطلب مقفول، مفيش خطوات تانية.</p>;
  return (
    <div className="space-y-3">
      <label className="block"><span className="label">ملحوظة <span className="font-normal text-ink-soft">(اختيارية، وبتظهر للعميل)</span></span><input value={note} onChange={(e) => setNote(e.target.value)} className="field" placeholder="مثال: المندوب هيوصل بكرة" /></label>
      <div className="flex flex-wrap gap-2">{next.map((s) => <button key={s} type="button" disabled={f.busy} className={`btn ${s === "cancelled" ? "btn-red" : "btn-ink"}`} onClick={() => { if (s === "cancelled" && !confirm("تلغي الطلب؟ الكميات هترجع للمخزون ومش هينفع ترجعه.")) return; void f.run(async () => { await api(`/api/admin/orders/${id}`, { method: "PATCH", body: { status: s, note } }); setNote(""); toast("حالة الطلب اتحدثت"); router.refresh(); }); }}>{DO[s]}</button>)}</div>
      <FormError>{f.error}</FormError>
    </div>
  );
}
export function PrintButton() { return <button type="button" className="btn btn-line" onClick={() => window.print()}>اطبع الطلب</button>; }
export function CopyButton({ text }: { text: string }) { const toast = useToast(); return <button type="button" className="btn btn-sm btn-line" onClick={() => navigator.clipboard.writeText(text).then(() => toast("الرسالة اتنسخت"), () => toast("المتصفح منع النسخ. حدد النص وانسخه بإيدك.", { kind: "error" }))}>انسخ الرسالة</button>; }
