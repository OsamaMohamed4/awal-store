"use client";
import { cloneElement, useId, useState, type FormEvent, type ReactElement, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { ApiError } from "@/lib/api";

type FieldEl = ReactElement<{ id?: string; className?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }>;
export function Field({ label, error, hint, optional, children, className = "" }: { label: string; error?: string; hint?: string; optional?: boolean; children: FieldEl; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="label">{label}{optional && <span className="font-normal text-ink-soft"> (اختياري)</span>}</label>
      {cloneElement(children, { id, className: `field ${children.props.className ?? ""}`, "aria-invalid": !!error, "aria-describedby": error || hint ? `${id}-d` : undefined })}
      {(error || hint) && <p id={`${id}-d`} className={error ? "err" : "mt-1 text-[13px] text-ink-soft"}>{error ?? hint}</p>}
    </div>
  );
}
/** حالة موحدة لكل الفورمز: انتظار، رسالة عامة، وأخطاء تحت كل خانة */
export function useForm() {
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [fields, setFields] = useState<Record<string, string>>({});
  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true); setError(""); setFields({});
    try { await fn(); }
    catch (e) {
      const a = e as ApiError; setFields(a.fields ?? {}); setError(a.message);
      setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
    }
    setBusy(false);
  };
  const submit = (fn: (f: Record<string, string>) => Promise<void>) => (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; void run(() => fn(f)); };
  return { busy, error, fields, run, submit, setError, setFields };
}
export const FormError = ({ children }: { children: ReactNode }) => (children ? <p role="alert" className="rounded-ctl border-2 border-red bg-red/5 px-4 py-2.5 text-[14px] font-medium text-red">{children}</p> : null);
export function Submit({ busy, children, className = "" }: { busy: boolean; children: ReactNode; className?: string }) {
  return <button type="submit" disabled={busy} className={`btn btn-ink ${className}`}>{busy && <LoaderCircle size={18} className="animate-spin" />}{children}</button>;
}
