import type { Metadata } from "next";
import { eq, sql } from "drizzle-orm";
import { AdminShell } from "@/components/admin/shell";
import { ToastProvider } from "@/components/toast";
import { db, orders } from "@/db";
import { requireAdmin } from "@/server/auth";
export const metadata: Metadata = { title: { default: "الإدارة", template: "%s | الإدارة" }, robots: { index: false } };
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const u = await requireAdmin(), [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(orders).where(eq(orders.status, "pending"));
  return <ToastProvider><AdminShell name={u.name} pending={Number(n)}>{children}</AdminShell></ToastProvider>;
}
