'use client';
import { useEffect, useState } from 'react';
import { Eye, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ProductPurchase } from './product-purchase';
const SELECT = '*,brands(name,slug),product_images(image_url,color_id,sort_order,is_primary),product_variants(id,color_id,size_id,stock,price_override,sku,colors(name,hex_code),shoe_sizes(eu,us,uk))';
export function QuickView({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false); const [p, setP] = useState<any>(null); const [err, setErr] = useState(false);
  useEffect(() => { if (!open) return; const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false); document.addEventListener('keydown', esc); document.body.style.overflow = 'hidden';
    if (!p) createClient().from('products').select(SELECT).eq('slug', slug).eq('is_active', true).maybeSingle().then(({ data }) => (data ? setP(data) : setErr(true)));
    return () => { document.removeEventListener('keydown', esc); document.body.style.overflow = ''; }; }, [open]); // eslint-disable-line
  return (<><button aria-label="Quick View" onClick={() => setOpen(true)} className="absolute right-2 top-2 z-10 rounded-full bg-white p-2 text-black shadow md:opacity-0 md:transition md:group-hover:opacity-100"><Eye className="h-4 w-4" /></button>
    {open && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setOpen(false)}><div role="dialog" aria-modal="true" aria-label="Quick View" onClick={(e) => e.stopPropagation()} className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-lg bg-white p-6 text-black dark:bg-neutral-900 dark:text-white">
      <button aria-label="Tutup" onClick={() => setOpen(false)} className="absolute right-3 top-3"><X className="h-5 w-5" /></button>
      {p ? <ProductPurchase p={p} /> : err ? <p className="py-10 text-center">Produk tidak tersedia.</p> : <div className="h-64 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />}</div></div>}</>);
}
