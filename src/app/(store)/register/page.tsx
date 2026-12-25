import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth-forms";
import { safeNext } from "@/lib/safe-next";
import { getUser } from "@/server/auth";
export const metadata: Metadata = { title: "حساب جديد" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next);
  return <div className="mx-auto max-w-md px-4 py-14"><h1 className="text-[44px]">اعمل حساب</h1><p className="mb-6 text-ink-soft">عشان تتابع طلباتك وتلاقي سلتك ومفضلتك على أي جهاز.</p><RegisterForm next={next} /></div>;
}
