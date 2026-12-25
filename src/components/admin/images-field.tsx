"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ImagePlus, LoaderCircle, X } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useToast } from "../toast";

export async function uploadImage(file: File) { const f = new FormData(); f.set("file", file); return (await api<{ url: string }>("/api/admin/uploads", { method: "POST", body: f })).url; }
export type Img = { url: string; color: string | null };
export function ImagesField({ value, onChange, colors, error }: { value: Img[]; onChange: (v: Img[]) => void; colors: string[]; error?: string }) {
  const input = useRef<HTMLInputElement>(null), toast = useToast(), [busy, setBusy] = useState(0), [over, setOver] = useState(false);
  const upload = async (files: File[]) => {
    const list = files.filter((f) => f.type.startsWith("image/")).slice(0, 12 - value.length); let cur = value; setBusy(list.length);
    for (const f of list) { try { cur = [...cur, { url: await uploadImage(f), color: null }]; onChange(cur); } catch (e) { toast(`${f.name}: ${(e as ApiError).message}`, { kind: "error" }); } setBusy((b) => b - 1); }
  };
  const move = (i: number, d: number) => { const n = [...value], [x] = n.splice(i, 1); n.splice(i + d, 0, x); onChange(n); };
  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {value.map((im, i) => (
          <li key={im.url} className="overflow-hidden rounded-paper border border-line bg-white">
            <div className="relative aspect-square bg-wall"><Image src={im.url} alt={`صورة ${i + 1}`} fill sizes="200px" className="object-contain p-1" />{i === 0 && <span className="absolute top-0 right-0 bg-ink px-2 text-[12px] text-white">الرئيسية</span>}</div>
            <div className="flex items-center justify-between p-1"><button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="قدم الصورة" className="grid size-9 place-items-center disabled:opacity-30"><ArrowRight size={16} /></button><button type="button" onClick={() => onChange(value.filter((_, x) => x !== i))} aria-label="شيل الصورة" className="grid size-9 place-items-center text-red"><X size={17} /></button><button type="button" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="أخر الصورة" className="grid size-9 place-items-center disabled:opacity-30"><ArrowLeft size={16} /></button></div>
            {colors.length > 1 && <select aria-label="لون الصورة" value={im.color ?? ""} onChange={(e) => onChange(value.map((x, k) => (k === i ? { ...x, color: e.target.value || null } : x)))} className="w-full border-t border-line bg-white px-2 py-1.5 text-[13px]"><option value="">كل الألوان</option>{colors.map((c) => <option key={c}>{c}</option>)}</select>}
          </li>
        ))}
        {value.length < 12 && <li><button type="button" onClick={() => input.current?.click()} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void upload([...e.dataTransfer.files]); }} className={`flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-paper border-2 border-dashed p-3 text-center text-[14px] ${over ? "border-ink bg-month" : "border-ink-soft hover:bg-wall"}`}>{busy > 0 ? <LoaderCircle className="animate-spin" /> : <ImagePlus />}{busy > 0 ? "بيترفع..." : "ارفع صور"}</button></li>}
      </ul>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => { void upload([...(e.target.files ?? [])]); e.target.value = ""; }} />
      <p className={error ? "err" : "mt-2 text-[13px] text-ink-soft"}>{error ?? "JPG أو PNG أو WebP لحد 8 ميجا. الأفضل صورة مربعة 1000×1000 أو أكبر. أول صورة هي اللي بتظهر في القوايم."}</p>
    </div>
  );
}
