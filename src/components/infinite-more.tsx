'use client';
import { useEffect, useRef, useState } from 'react';
import { ProductCard, type ProductCardData } from './product-card';
export function InfiniteMore({ qs, startPage, totalPages }: { qs: string; startPage: number; totalPages: number }) {
  const [items, setItems] = useState<ProductCardData[]>([]); const [page, setPage] = useState(startPage); const [busy, setBusy] = useState(false); const [err, setErr] = useState(false); const ref = useRef<HTMLDivElement>(null);
  const done = page >= totalPages;
  async function more() {
    if (busy || done) return; setBusy(true); setErr(false);
    try { const r = await fetch(`/api/products?${qs}&page=${page + 1}`); if (!r.ok) throw new Error(); const d = await r.json(); setItems((a) => [...a, ...d.items]); setPage(page + 1); } catch { setErr(true); }
    setBusy(false);
  }
  useEffect(() => { const el = ref.current; if (!el || done || err) return; const io = new IntersectionObserver((e) => e[0].isIntersecting && more(), { rootMargin: '300px' }); io.observe(el); return () => io.disconnect(); }); // eslint-disable-line
  return (<>{items.length > 0 && <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
    <div ref={ref} className="mt-8 text-center text-sm text-neutral-500">{busy ? 'Memuat...' : err ? <button onClick={more} className="underline">Gagal memuat. Coba lagi</button> : done ? 'Semua produk sudah ditampilkan.' : <button onClick={more} className="underline">Muat lebih banyak</button>}</div></>);
}
