import { create } from 'zustand';
import { persist } from 'zustand/middleware';
export const MAX_COMPARE = 3;
type Item = { id: string; slug: string; name: string };
export const useCompare = create<{ items: Item[]; toggle: (i: Item) => void; remove: (id: string) => void; clear: () => void }>()(persist((set) => ({
  items: [],
  toggle: (i) => set((s) => s.items.some((x) => x.id === i.id) ? { items: s.items.filter((x) => x.id !== i.id) } : s.items.length >= MAX_COMPARE ? s : { items: [...s.items, i] }),
  remove: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })), clear: () => set({ items: [] }),
}), { name: 'blacklove-compare' }));
