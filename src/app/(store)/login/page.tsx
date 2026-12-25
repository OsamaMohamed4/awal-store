import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { safeNext } from "@/lib/safe-next";
import { getUser } from "@/server/auth";
export const metadata: Metadata = { title: "تسجيل الدخول" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next);
  return <div className="mx-auto max-w-md px-4 py-14"><h1 className="mb-6 text-[44px]">تسجيل الدخول</h1><LoginForm next={next} /></div>;
}
