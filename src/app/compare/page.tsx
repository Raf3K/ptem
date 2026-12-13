'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useCompare } from '@/lib/compare-store';
import { rupiah } from '@/lib/utils';
export default function ComparePage() {
  const { items, remove, clear } = useCompare(); const [rows, setRows] = useState<any[]>([]); const [m, setM] = useState(false);
  useEffect(() => { setM(true); }, []);
  useEffect(() => { if (!m) return; if (!items.length) return setRows([]);
    createClient().from('products').select('id,name,slug,base_price,discount_price,material,gender,avg_rating,review_count,brands(name),product_images(image_url,is_primary),product_variants(stock,colors(name),shoe_sizes(eu))').in('id', items.map((i) => i.id)).then(({ data }) => setRows(data ?? [])); }, [items, m]);
  if (!m) return <div className="h-64" />;
  if (!items.length) return <div className="py-24 text-center text-neutral-500"><p>Belum ada produk untuk dibandingkan.</p><Link href="/shop" className="underline">Jelajahi produk</Link></div>;
  const spec = (label: string, fn: (p: any) => React.ReactNode) => <tr><th className="w-32 border-b p-3 text-left align-top dark:border-neutral-800">{label}</th>{rows.map((p) => <td key={p.id} className="border-b p-3 align-top dark:border-neutral-800">{fn(p)}</td>)}</tr>;
  return (<div className="mx-auto max-w-5xl px-4 py-10"><div className="mb-4 flex items-center justify-between"><h1 className="font-serif text-4xl">Bandingkan Produk</h1><button onClick={clear} className="text-sm underline">Kosongkan</button></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm"><tbody>
      {spec('Produk', (p) => <div><div className="relative mb-2 aspect-square w-32 overflow-hidden rounded bg-neutral-100 dark:bg-neutral-900">{p.product_images[0] && <Image src={(p.product_images.find((i: any) => i.is_primary) ?? p.product_images[0]).image_url} alt={p.name} fill unoptimized className="object-cover" />}</div><Link href={`/products/${p.slug}`} className="font-medium underline">{p.name}</Link><br /><button className="text-xs text-red-500 underline" onClick={() => remove(p.id)}>Hapus</button></div>)}
      {spec('Brand', (p) => p.brands?.name ?? '-')}{spec('Harga', (p) => p.discount_price && p.discount_price < p.base_price ? <><b>{rupiah(p.discount_price)}</b> <s className="text-neutral-400">{rupiah(p.base_price)}</s></> : rupiah(p.base_price))}
      {spec('Rating', (p) => `${Number(p.avg_rating).toFixed(1)} / 5 (${p.review_count})`)}{spec('Gender', (p) => p.gender)}{spec('Material', (p) => p.material ?? '-')}
      {spec('Warna', (p) => Array.from(new Set(p.product_variants.map((v: any) => v.colors?.name))).join(', ') || '-')}
      {spec('Ukuran tersedia (EU)', (p) => Array.from(new Set<number>(p.product_variants.filter((v: any) => v.stock > 0).map((v: any) => v.shoe_sizes?.eu))).sort((a, b) => a - b).join(', ') || 'Habis')}
    </tbody></table></div></div>);
}
