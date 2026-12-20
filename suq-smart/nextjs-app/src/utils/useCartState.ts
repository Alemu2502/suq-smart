'use client';

import { useCallback, useState } from 'react';
import { Language, Product, ToastType } from '@/types/pos';
import { formatDisplayName } from '@/utils/ethiopicScript';
import { clampQty } from '@/utils/money';
import { CartLine } from '@/components/pos/SellWorkspace';

export function useCartState(
  lang: Language,
  products: Product[],
  notify: (msg: string, type?: ToastType) => void
) {
  const [cart, setCart] = useState<CartLine[]>([]);

  const addToCart = useCallback((product: Product) => {
    const live = products.find((p) => p.id === product.id) ?? product;
    if (live.stockQty <= 0) return;
    setCart((prev) => {
      const found = prev.find((l) => l.product.id === live.id);
      if (found) {
        return found.qty < live.stockQty
          ? prev.map((l) => (l.product.id === live.id ? { product: live, qty: Math.min(live.stockQty, clampQty(l.qty + 1)) } : l))
          : prev;
      }
      return [...prev, { product: live, qty: Math.min(live.stockQty, 1) }];
    });
    notify(`+1 ${formatDisplayName(live.nameAm, lang)}`, 'info');
  }, [lang, notify, products]);

  const adjustCartQty = useCallback((id: string, delta: number) => {
    setCart((p) => p.map((l) => (l.product.id === id ? { ...l, qty: Math.min(l.product.stockQty, clampQty(l.qty + delta)) } : l)).filter((l) => l.qty > 0));
  }, []);

  const setCartQty = useCallback((id: string, qty: number) => {
    setCart((p) => p.map((l) => (l.product.id === id ? { ...l, qty: Math.min(l.product.stockQty, clampQty(qty)) } : l)).filter((l) => l.qty > 0));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const syncCartProduct = useCallback((id: string, updated: Product) => {
    setCart((p) => p.map((l) => (l.product.id === id ? { product: updated, qty: Math.min(updated.stockQty, l.qty) } : l)).filter((l) => l.qty > 0));
  }, []);

  const removeCartProduct = useCallback((id: string) => {
    setCart((p) => p.filter((l) => l.product.id !== id));
  }, []);

  return { cart, addToCart, adjustCartQty, setCartQty, clearCart, syncCartProduct, removeCartProduct };
}
