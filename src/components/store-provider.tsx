"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { Cart } from "@/server/basket";
import { api, ApiError } from "@/lib/api";
import { useToast } from "./toast";

type Store = {
  count: number; saved: Set<string>; setCart: (c: Cart) => void;
  add: (variantId: string, qty?: number) => Promise<boolean>; toggleSaved: (productId: string) => Promise<void>;
};
const Ctx = createContext<Store | null>(null);
export function useStore() { const s = useContext(Ctx); if (!s) throw new Error("StoreProvider missing"); return s; }

export function StoreProvider({ initialCount, initialSaved, children }: { initialCount: number; initialSaved: string[]; children: ReactNode }) {
  const toast = useToast();
  const [count, setCount] = useState(initialCount), [saved, setSaved] = useState(() => new Set(initialSaved));
  const setCart = useCallback((c: Cart) => setCount(c.count), []);
  const add = useCallback(async (variantId: string, qty = 1) => {
    try {
      setCart(await api<Cart>("/api/cart", { method: "POST", body: { variantId, qty } }));
      toast("اتضاف للسلة", { href: "/cart", action: "روح للسلة" });
      return true;
    } catch (e) { toast((e as ApiError).message, { kind: "error" }); return false; }
  }, [setCart, toast]);
  const toggleSaved = useCallback(async (productId: string) => {
    const on = !saved.has(productId);
    const flip = (v: boolean) => setSaved((s) => { const n = new Set(s); if (v) n.add(productId); else n.delete(productId); return n; });
    flip(on);
    try { setSaved(new Set(await api<string[]>("/api/wishlist", { method: "POST", body: { productId, saved: on } }))); toast(on ? "اتحفظ في المفضلة" : "اتشال من المفضلة", on ? { href: "/wishlist", action: "المفضلة" } : {}); }
    catch (e) { flip(!on); toast((e as ApiError).message, { kind: "error" }); }
  }, [saved, toast]);
  return <Ctx.Provider value={{ count, saved, setCart, add, toggleSaved }}>{children}</Ctx.Provider>;
}
