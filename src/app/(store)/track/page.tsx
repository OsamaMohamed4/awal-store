import type { Metadata } from "next";
import { TrackForm } from "@/components/auth-forms";
export const metadata: Metadata = { title: "تتبع طلبك" };
export default function Page() { return <div className="mx-auto max-w-md px-4 py-14"><h1 className="text-[44px]">تتبع طلبك</h1><p className="mb-6 text-ink-soft">اكتب رقم الطلب والموبايل وهتشوف وصل لفين.</p><TrackForm /></div>; }
