import type { Metadata, Viewport } from "next";
import "./globals.css";
import { siteUrl } from "@/lib/config";
import { getSettings } from "@/server/settings";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#1d1a5b", width: "device-width", initialScale: 1 };
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteUrl),
    title: { default: `${s.storeName} | كل شهر عروض جديدة`, template: `%s | ${s.storeName}` },
    description: "لبس وبقالة وأجهزة وإكسسوارات في مكان واحد، وكل شهر عروض وخصومات جديدة. الأسعار بالجنيه المصري والدفع عند الاستلام.",
    openGraph: { type: "website", locale: "ar_EG", siteName: s.storeName, images: ["/brand/og.png"] },
    // المتجر التجريبي مايظهرش في جوجل لحد ما تقفل وضع التجربة من الإعدادات
    robots: s.demoMode ? { index: false, follow: false } : undefined,
  };
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ar" dir="rtl" data-scroll-behavior="smooth"><body>{children}</body></html>;
}
