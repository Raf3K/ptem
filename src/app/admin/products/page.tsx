import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DeleteProduct, ToggleActive } from '@/components/admin-actions';
import { rupiah } from '@/lib/utils';
export const dynamic = 'force-dynamic';
export default async function AdminProducts() {
  const { data } = await createClient().from('products').select('id,name,sku,base_price,discount_price,is_active,sold_count,brands(name),product_variants(stock)').order('created_at', { ascending: false });
  return (<><div className="mb-4 flex items-center justify-between"><h1 className="font-serif text-3xl">Produk</h1><Link href="/admin/products/new" className="bg-accent px-4 py-2 text-sm font-semibold text-white">Tambah Produk</Link></div>
    <ul className="divide-y text-sm dark:divide-neutral-800">{data?.map((p: any) => <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
      <span><b>{p.name}</b> <span className="text-neutral-500">{p.sku} &middot; {p.brands?.name}</span></span><span>{rupiah(p.discount_price ?? p.base_price)}</span>
      <span>Stok {p.product_variants.reduce((a: number, v: any) => a + v.stock, 0)} &middot; terjual {p.sold_count}</span>
      <span className="flex gap-3"><Link href={`/admin/products/${p.id}`} className="text-xs underline">Edit</Link><ToggleActive id={p.id} active={p.is_active} /><DeleteProduct id={p.id} /></span></li>)}</ul></>);
}
