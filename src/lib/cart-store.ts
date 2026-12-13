import { create } from 'zustand';
import { persist } from 'zustand/middleware';
export type CartLine = { variantId: string; productId: string; slug: string; name: string; image?: string; color: string; size: string; price: number; qty: number; stock: number };
type S = { lines: CartLine[]; add: (l: CartLine) => void; remove: (id: string) => void; setQty: (id: string, q: number) => void; clear: () => void };
// Cart guest di localStorage. Harga di sini hanya tampilan; harga final selalu dihitung ulang di database.
export const useCart = create<S>()(persist((set) => ({
  lines: [],
  add: (l) => set((s) => {
    const ex = s.lines.find((x) => x.variantId === l.variantId);
    if (!ex) return { lines: [...s.lines, { ...l, qty: Math.min(l.qty, l.stock) }] };
    return { lines: s.lines.map((x) => x.variantId === l.variantId ? { ...x, stock: l.stock, price: l.price, qty: Math.min(x.qty + l.qty, l.stock) } : x) };
  }),
  remove: (id) => set((s) => ({ lines: s.lines.filter((x) => x.variantId !== id) })),
  setQty: (id, q) => set((s) => ({ lines: s.lines.map((x) => x.variantId === id ? { ...x, qty: Math.max(1, Math.min(q, x.stock)) } : x) })),
  clear: () => set({ lines: [] }),
}), { name: 'blacklove-cart' }));
