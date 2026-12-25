"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck, X } from "lucide-react";

type Toast = { id: number; text: string; kind: "ok" | "error"; href?: string; action?: string };
const Ctx = createContext<(text: string, opts?: { kind?: "ok" | "error"; href?: string; action?: string }) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const drop = (id: number) => setList((l) => l.filter((t) => t.id !== id));
  const push = useCallback((text: string, o: { kind?: "ok" | "error"; href?: string; action?: string } = {}) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l.slice(-2), { id, text, kind: o.kind ?? "ok", href: o.href, action: o.action }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), o.kind === "error" ? 6500 : 4000);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="no-print pointer-events-none fixed inset-x-4 bottom-4 z-[80] flex flex-col items-center gap-2 sm:items-start" role="status" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} style={{ animation: "toast-in .2s ease-out" }} className={`pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-ctl px-4 py-3 text-[14px] font-medium text-white shadow-paper ${t.kind === "ok" ? "bg-ink" : "bg-red"}`}>
            {t.kind === "ok" ? <CircleCheck size={20} className="shrink-0 text-month" /> : <CircleAlert size={20} className="shrink-0" />}
            <span className="grow">{t.text}</span>
            {t.href && <Link href={t.href} onClick={() => drop(t.id)} className="shrink-0 font-bold underline underline-offset-4">{t.action}</Link>}
            <button onClick={() => drop(t.id)} aria-label="إغلاق" className="-m-1 shrink-0 p-1"><X size={16} /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
