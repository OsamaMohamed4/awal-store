import type { Metadata } from "next";
import { BackupButton } from "@/components/admin/backup-button";
import { PagesForm, ShippingForm, StoreForm } from "@/components/admin/settings-forms";
import { PageHead } from "@/components/admin/shell";
import { PasswordForm } from "@/components/auth-forms";
import { requireAdmin } from "@/server/auth";
import { getPages, getSettings, getShippingRates } from "@/server/settings";
export const metadata: Metadata = { title: "الإعدادات" };
export default async function Page() {
  await requireAdmin();
  const [s, rates, pages] = await Promise.all([getSettings(), getShippingRates(), getPages()]), c = "panel p-5 sm:p-7";
  return (
    <div className="max-w-5xl space-y-6"><PageHead title="الإعدادات" />
      <section className={c}><h2 className="mb-5 text-[26px]">بيانات المتجر</h2><StoreForm initial={s} /></section>
      <section className={c}><h2 className="text-[26px]">الشحن لكل محافظة</h2><p className="mb-5 text-ink-soft">الأرقام الحالية مبدئية. عدلها حسب اتفاقك مع شركة الشحن، واقفل أي محافظة مش بتوصلها.</p><ShippingForm initial={rates} /></section>
      <section className={c}><h2 className="text-[26px]">السياسات</h2><p className="mb-5 text-ink-soft">نصوص مبدئية. راجعها مع محامي قبل ما تبدأ البيع.</p><PagesForm pages={pages} /></section>
      <section className={c}><h2 className="text-[26px]">نسخة احتياطية</h2><p className="mb-5 max-w-[65ch] text-ink-soft">ملف واحد فيه كل المنتجات والطلبات والعملاء والصور المرفوعة. نزله مرة في الأسبوع على الأقل، واحفظه في مكان آمن لأن فيه بيانات عملائك.</p><BackupButton /></section>
      <section id="password" className={c}><h2 className="mb-5 text-[26px]">كلمة سر الإدارة</h2><PasswordForm /></section>
    </div>
  );
}
