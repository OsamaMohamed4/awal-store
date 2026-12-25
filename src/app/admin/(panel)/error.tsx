"use client";
export default function AdminError({ reset }: { error: Error; reset: () => void }) { return <div className="panel p-8"><h1 className="text-[30px]">الصفحة ماحملتش</h1><p className="mt-2 mb-5">حصلت مشكلة في قراءة البيانات. جرب تاني، ولو اتكررت راجع سجل السيرفر.</p><button className="btn btn-ink" onClick={reset}>جرب تاني</button></div>; }
