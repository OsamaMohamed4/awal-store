"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, LoaderCircle, Plus } from "lucide-react";
import { useStore } from "./store-provider";

export function HeartButton({ productId, name, className = "", label = false }: { productId: string; name: string; className?: string; label?: boolean }) {
  const { saved, toggleSaved } = useStore(), router = useRouter(), on = saved.has(productId);
  return (
    <button type="button" aria-pressed={on} aria-label={label ? undefined : on ? `شيل ${name} من المفضلة` : `احفظ ${name} في المفضلة`} onClick={async () => { await toggleSaved(productId); if (location.pathname === "/wishlist") router.refresh(); }} className={className}>
      <Heart size={20} className={on ? "fill-red stroke-red" : ""} />{label && (on ? "محفوظ في المفضلة" : "احفظه في المفضلة")}
    </button>
  );
}
export function AddButton({ variantId, slug, disabledText, hint }: { variantId: string | null; slug: string; disabledText?: string; hint: string }) {
  const { add } = useStore(), [busy, setBusy] = useState(false);
  const cls = "btn btn-sm btn-line w-full";
  if (disabledText) return <button type="button" disabled className="btn btn-sm w-full border-line bg-wall text-ink-soft">{disabledText}</button>;
  if (!variantId) return <Link href={`/p/${slug}`} className={cls}>{hint}</Link>;
  return (
    <button type="button" disabled={busy} className={cls} onClick={async () => { setBusy(true); await add(variantId); setBusy(false); }}>
      {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Plus size={17} />} أضف للسلة
    </button>
  );
}
