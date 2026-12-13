'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { rupiah } from '@/lib/utils';
import { MAX_COMPARE, useCompare } from '@/lib/compare-store';
const KEY = 'bl-recent'; type Recent = { id: string; slug: string; name: string; price: number; image?: string };
const read = (): Recent[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { return []; } };
export function TrackView({ item }: { item: Recent }) {
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify([item, ...read().filter((x) => x.id !== item.id)].slice(0, 10))); } catch {} }, [item.id]); // eslint-disable-line
  return null;
}
export function RecentlyViewed({ excludeId }: { excludeId: string }) {
  const [items, setItems] = useState<Recent[]>([]); useEffect(() => setItems(read().filter((x) => x.id !== excludeId).slice(0, 4)), [excludeId]);
  if (!items.length) return null;
  return (<section className="mt-16"><h2 className="mb-4 font-serif text-2xl">Terakhir Dilihat</h2><div className="grid grid-cols-2 gap-4 md:grid-cols-4">{items.map((p) => (
    <Link key={p.id} href={`/products/${p.slug}`} className="text-sm"><div className="relative aspect-square overflow-hidden rounded bg-neutral-100 dark:bg-neutral-900">{p.image && <Image src={p.image} alt={p.name} fill unoptimized className="object-cover" />}</div><p className="mt-2 font-medium">{p.name}</p><p>{rupiah(p.price)}</p></Link>))}</div></section>);
}
export function CompareButton({ item }: { item: { id: string; slug: string; name: string } }) {
  const { items, toggle } = useCompare(); const [m, setM] = useState(false); useEffect(() => setM(true), []);
  const on = m && items.some((x) => x.id === item.id); const full = m && !on && items.length >= MAX_COMPARE;
  return (<div className="mt-4 flex items-center gap-3 text-sm"><button disabled={full} onClick={() => toggle(item)} className="border px-3 py-1 disabled:opacity-40">{on ? 'Hapus dari perbandingan' : full ? `Maksimal ${MAX_COMPARE} produk` : 'Bandingkan'}</button>
    {m && items.length > 0 && <Link href="/compare" className="underline">Lihat perbandingan ({items.length})</Link>}</div>);
}
