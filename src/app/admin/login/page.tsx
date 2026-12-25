import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { Logo } from "@/components/logo";
import { ToastProvider } from "@/components/toast";
import { getUser } from "@/server/auth";
export const metadata: Metadata = { title: "دخول الإدارة", robots: { index: false } };
export default async function Page() {
  const u = await getUser();
  if (u?.role === "admin") redirect("/admin");
  return <ToastProvider><main className="grid min-h-dvh place-items-center bg-ink px-4"><div className="w-full max-w-sm rounded-paper bg-white p-7"><Logo className="h-11" /><h1 className="mt-6 mb-5 text-[30px]">دخول الإدارة</h1><LoginForm admin next="/admin" /></div></main></ToastProvider>;
}
