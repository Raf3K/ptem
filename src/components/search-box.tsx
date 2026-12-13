'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
export function SearchBox() {
  const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const [res, setRes] = useState<{ products: any[]; brands: any[] }>({ products: [], brands: [] });
  useEffect(() => { const term = q.replace(/[%,()]/g, ' ').trim(); if (term.length < 2) return setRes({ products: [], brands: [] });
    const t = setTimeout(async () => { const sb = createClient();
      const [p, b] = await Promise.all([sb.from('products').select('name,slug').eq('is_active', true).ilike('name', `%${term}%`).limit(5), sb.from('brands').select('name,slug').eq('is_active', true).ilike('name', `%${term}%`).limit(2)]);
      setRes({ products: p.data ?? [], brands: b.data ?? [] }); }, 250); return () => clearTimeout(t); }, [q]);
  return (<form action="/shop" className="relative" onBlur={() => setTimeout(() => setOpen(false), 150)}>
    <input name="q" value={q} autoComplete="off" onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} placeholder="Cari sepatu atau brand..." className="w-full rounded-full border border-neutral-300 bg-transparent px-4 py-1.5 text-sm dark:border-neutral-700" />
    {open && (res.products.length > 0 || res.brands.length > 0) && <ul className="absolute left-0 right-0 top-full z-50 mt-1 rounded border bg-white py-1 text-sm text-black shadow-lg dark:border-neutral-700 dark:bg-neutral-900 dark:text-white">
      {res.brands.map((b) => <li key={b.slug}><Link href={`/shop?brand=${b.slug}`} className="block px-3 py-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800">Brand: <b>{b.name}</b></Link></li>)}
      {res.products.map((p) => <li key={p.slug}><Link href={`/products/${p.slug}`} className="block px-3 py-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800">{p.name}</Link></li>)}</ul>}</form>);
}
