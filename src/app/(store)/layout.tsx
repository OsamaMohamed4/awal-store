import type { CSSProperties } from "react";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { StoreProvider } from "@/components/store-provider";
import { ToastProvider } from "@/components/toast";
import { getUser } from "@/server/auth";
import { getCart, wishlistIds } from "@/server/basket";
import { getActiveCampaigns, getCategoryTree } from "@/server/catalog";
import { getPages, getSettings } from "@/server/settings";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [tree, settings, user, cart, saved, camps, pages] = await Promise.all([getCategoryTree(), getSettings(), getUser(), getCart(), wishlistIds(), getActiveCampaigns(), getPages()]);
  return (
    <div style={{ "--month": camps[0]?.color ?? "#7fe0c3" } as CSSProperties} className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-ink focus:p-3 focus:text-white">تخطى للمحتوى</a>
      <ToastProvider>
        <StoreProvider initialCount={cart.count} initialSaved={saved}>
          <Header tree={tree} user={user && { name: user.name, role: user.role }} demo={settings.demoMode} />
          <main id="main" className="grow">{children}</main>
          <Footer tree={tree} s={settings} pages={pages.map((p) => ({ slug: p.slug, title: p.title }))} />
        </StoreProvider>
      </ToastProvider>
    </div>
  );
}
