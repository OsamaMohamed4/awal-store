"use client";
import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { useToast } from "../toast";

export function BackupButton() {
  const toast = useToast(), [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/backup", { method: "POST" });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error?.message ?? "النسخة ماكملتش. جرب تاني.");
      const url = URL.createObjectURL(await res.blob()), a = document.createElement("a");
      a.href = url; a.download = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? "awel-backup.zip"; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      toast("النسخة الاحتياطية نزلت على جهازك");
    } catch (e) { toast((e as Error).message, { kind: "error" }); }
    setBusy(false);
  };
  return <button type="button" className="btn btn-line" disabled={busy} onClick={run}>{busy ? <LoaderCircle size={18} className="animate-spin" /> : <Download size={18} />}{busy ? "بتتجهز..." : "نزل نسخة احتياطية"}</button>;
}
