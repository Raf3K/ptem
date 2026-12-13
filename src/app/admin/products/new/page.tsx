import { createClient } from '@/lib/supabase/server';
import { ProductForm } from '@/components/admin-product';
export default async function NewProduct() {
  const sb = createClient(); const [b, c] = await Promise.all([sb.from('brands').select('id,name').order('name'), sb.from('categories').select('id,name').order('sort_order')]);
  return <><h1 className="mb-4 font-serif text-3xl">Produk Baru</h1><p className="mb-4 text-sm text-neutral-500">Varian dan gambar dapat ditambahkan setelah produk dibuat.</p><ProductForm brands={b.data ?? []} categories={c.data ?? []} /></>;
}
