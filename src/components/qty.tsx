"use client";
import { Minus, Plus, Trash2 } from "lucide-react";
export function Qty({ value, max, onChange, disabled, name, removable }: { value: number; max: number; onChange: (v: number) => void; disabled?: boolean; name: string; removable?: boolean }) {
  const b = "grid size-11 place-items-center disabled:opacity-30 enabled:hover:bg-wall";
  return (
    <div className="inline-flex items-center rounded-ctl border-2 border-ink" role="group" aria-label={`كمية ${name}`}>
      <button type="button" className={b} disabled={disabled || (!removable && value <= 1)} onClick={() => onChange(value - 1)} aria-label={removable && value === 1 ? "شيل من السلة" : "قلل الكمية"}>{removable && value === 1 ? <Trash2 size={17} /> : <Minus size={17} />}</button>
      <output className="w-9 text-center text-[16px] font-bold" aria-live="polite">{value}</output>
      <button type="button" className={b} disabled={disabled || value >= max} onClick={() => onChange(value + 1)} aria-label="زود الكمية"><Plus size={17} /></button>
    </div>
  );
}
