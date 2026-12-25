"use client";
import { Empty } from "@/components/ui";
export default function StoreError({ reset }: { error: Error; reset: () => void }) {
  return <Empty page title="الصفحة ماحملتش" text="حصلت مشكلة عندنا. جرب تاني، ولو فضلت المشكلة ارجعلنا بعد شوية."><button className="btn btn-ink" onClick={reset}>جرب تاني</button></Empty>;
}
