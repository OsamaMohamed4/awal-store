"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Field, FormError, Submit, useForm } from "./form";
import { useToast } from "./toast";

type R = { name: string; role: string };
export function LoginForm({ next, admin }: { next: string; admin?: boolean }) {
  const f = useForm(), router = useRouter();
  return (
    <form noValidate className="space-y-4" onSubmit={f.submit(async (v) => { const u = await api<R>("/api/auth/login", { method: "POST", body: v }); router.replace(u.role === "admin" ? "/admin" : next); router.refresh(); })}>
      <FormError>{f.error}</FormError>
      <Field label="الموبايل أو البريد" error={f.fields.login}><input name="login" autoComplete="username" dir="ltr" className="text-right" /></Field>
      <Field label="كلمة السر" error={f.fields.password}><input name="password" type="password" autoComplete="current-password" dir="ltr" className="text-right" /></Field>
      <Submit busy={f.busy} className="w-full">دخول</Submit>
      {!admin && <p className="text-center text-[14px]">مالكش حساب؟ <Link href={`/register?next=${encodeURIComponent(next)}`} className="link">اعمل حساب جديد</Link></p>}
    </form>
  );
}
export function RegisterForm({ next }: { next: string }) {
  const f = useForm(), router = useRouter();
  return (
    <form noValidate className="space-y-4" onSubmit={f.submit(async (v) => { await api<R>("/api/auth/register", { method: "POST", body: v }); router.replace(next); router.refresh(); })}>
      <FormError>{f.error}</FormError>
      <Field label="الاسم بالكامل" error={f.fields.name}><input name="name" autoComplete="name" /></Field>
      <Field label="رقم الموبايل" error={f.fields.phone}><input name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className="text-right" placeholder="01xxxxxxxxx" /></Field>
      <Field label="البريد الإلكتروني" optional error={f.fields.email}><input name="email" type="email" autoComplete="email" dir="ltr" className="text-right" /></Field>
      <Field label="كلمة السر" error={f.fields.password} hint="8 حروف أو أكتر"><input name="password" type="password" autoComplete="new-password" dir="ltr" className="text-right" /></Field>
      <Submit busy={f.busy} className="w-full">اعمل الحساب</Submit>
      <p className="text-center text-[14px]">عندك حساب؟ <Link href={`/login?next=${encodeURIComponent(next)}`} className="link">سجل دخولك</Link></p>
    </form>
  );
}
export function LogoutButton({ className = "btn btn-line", to = "/" }: { className?: string; to?: string }) {
  const router = useRouter(), f = useForm();
  return <button type="button" disabled={f.busy} className={className} onClick={() => f.run(async () => { await api("/api/auth/logout", { method: "POST" }); router.replace(to); router.refresh(); })}>خروج</button>;
}
export function ProfileForm({ user }: { user: { name: string; phone: string; email: string } }) {
  const f = useForm(), toast = useToast(), router = useRouter();
  return (
    <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={f.submit(async (v) => { await api("/api/account", { method: "PUT", body: v }); toast("بياناتك اتحفظت"); router.refresh(); })}>
      <div className="sm:col-span-2 empty:hidden"><FormError>{f.error}</FormError></div>
      <Field label="الاسم" error={f.fields.name}><input name="name" defaultValue={user.name} /></Field>
      <Field label="رقم الموبايل" error={f.fields.phone}><input name="phone" dir="ltr" className="text-right" defaultValue={user.phone} /></Field>
      <Field label="البريد الإلكتروني" optional error={f.fields.email}><input name="email" dir="ltr" className="text-right" defaultValue={user.email} /></Field>
      <div className="sm:col-span-2"><Submit busy={f.busy}>احفظ البيانات</Submit></div>
    </form>
  );
}
export function PasswordForm() {
  const f = useForm(), toast = useToast();
  return (
    <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { const el = e.currentTarget; void f.submit(async (v) => { await api("/api/account/password", { method: "POST", body: v }); toast("كلمة السر اتغيرت، وخرجنا أي جهاز تاني"); el.reset(); })(e); }}>
      <div className="sm:col-span-2 empty:hidden"><FormError>{f.error}</FormError></div>
      <Field label="كلمة السر الحالية" error={f.fields.current}><input name="current" type="password" autoComplete="current-password" dir="ltr" /></Field>
      <Field label="كلمة السر الجديدة" error={f.fields.next} hint="8 حروف أو أكتر"><input name="next" type="password" autoComplete="new-password" dir="ltr" /></Field>
      <div className="sm:col-span-2"><Submit busy={f.busy}>غير كلمة السر</Submit></div>
    </form>
  );
}
export function TrackForm() {
  const f = useForm(), router = useRouter();
  return (
    <form noValidate className="space-y-4" onSubmit={f.submit(async (v) => { router.push((await api<{ url: string }>("/api/orders/track", { method: "POST", body: v })).url); })}>
      <FormError>{f.error}</FormError>
      <Field label="رقم الطلب" error={f.fields.number} hint="بيبدأ بحرف A وموجود في رسالة التأكيد"><input name="number" dir="ltr" className="text-right" placeholder="A2612-XXXXXX" /></Field>
      <Field label="رقم الموبايل اللي طلبت بيه" error={f.fields.phone}><input name="phone" type="tel" inputMode="tel" dir="ltr" className="text-right" placeholder="01xxxxxxxxx" /></Field>
      <Submit busy={f.busy} className="w-full">تتبع الطلب</Submit>
    </form>
  );
}
export function CancelOrder({ number, orderKey }: { number: string; orderKey?: string }) {
  const f = useForm(), toast = useToast(), router = useRouter();
  return <><button type="button" disabled={f.busy} className="btn btn-red" onClick={() => { if (confirm("تلغي الطلب ده؟")) void f.run(async () => { await api(`/api/orders/${number}/cancel`, { method: "POST", body: { key: orderKey } }); toast("الطلب اتلغى"); router.refresh(); }); }}>إلغاء الطلب</button><FormError>{f.error}</FormError></>;
}
