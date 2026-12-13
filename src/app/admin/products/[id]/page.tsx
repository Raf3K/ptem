import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ImageManager, ProductForm, VariantManager } from '@/components/admin-product';
export const dynamic = 'force-dynamic';
export default async function EditProduct({ params }: { params: { id: string } }) {
  const sb = createClient();
  const { data: p } = await sb.from('products').select('*,product_images(*),product_variants(id,sku,stock,colors(name),shoe_sizes(eu))').eq('id', params.id).maybeSingle();
  if (!p) notFound();
  const [b, c, col, sz] = await Promise.all([sb.from('brands').select('id,name').order('name'), sb.from('categories').select('id,name').order('sort_order'), sb.from('colors').select('id,name').order('name'), sb.from('shoe_sizes').select('id,eu').order('eu')]);
  const variants = [...p.product_variants].sort((a: any, b: any) => a.colors.name.localeCompare(b.colors.name) || a.shoe_sizes.eu - b.shoe_sizes.eu);
  const images = [...p.product_images].sort((a: any, b: any) => a.sort_order - b.sort_order);
  return (<div className="space-y-10"><section><h1 className="mb-4 font-serif text-3xl">{p.name}</h1><ProductForm product={p} brands={b.data ?? []} categories={c.data ?? []} /></section>
    <section><h2 className="mb-3 font-serif text-2xl">Gambar per warna</h2><ImageManager productId={p.id} colors={col.data ?? []} images={images} /></section>
    <section><h2 className="mb-3 font-serif text-2xl">Varian &amp; stok</h2><VariantManager product={p} colors={col.data ?? []} sizes={sz.data ?? []} variants={variants} /></section></div>);
}
