'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/client';
import { uploadImage } from '@/lib/upload';
import { slugify } from '@/lib/utils';
import { StockEditor } from './admin-actions';

const i = 'w-full rounded border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700';
const schema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter'), sku: z.string().trim().min(2, 'SKU wajib diisi').max(40),
  base_price: z.number().int().min(0, 'Harga tidak valid'), discount_price: z.number().int().min(0).nullable(), cost_price: z.number().int().min(0),
}).refine((d) => d.discount_price === null || d.discount_price <= d.base_price, { message: 'Harga diskon tidak boleh lebih besar dari harga normal' });

export function ProductForm({ product, brands, categories }: { product?: any; brands: any[]; categories: any[] }) {
  const sb = createClient(); const r = useRouter(); const p = product ?? {};
  const [f, setF] = useState({ name: p.name ?? '', sku: p.sku ?? '', description: p.description ?? '', material: p.material ?? '', brand_id: p.brand_id ?? '', category_id: p.category_id ?? '', gender: p.gender ?? 'unisex',
    base_price: String(p.base_price ?? ''), discount_price: p.discount_price != null ? String(p.discount_price) : '', cost_price: String(p.cost_price ?? 0),
    is_active: p.is_active ?? true, is_new_arrival: p.is_new_arrival ?? false, is_best_seller: p.is_best_seller ?? false, is_featured: p.is_featured ?? false });
  const [msg, setMsg] = useState('');
  const set = (k: string, v: any) => setF((s) => ({ ...s, [k]: v }));
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg('');
    const parsed = schema.safeParse({ name: f.name, sku: f.sku, base_price: Number(f.base_price), discount_price: f.discount_price === '' ? null : Number(f.discount_price), cost_price: Number(f.cost_price) });
    if (!parsed.success) return setMsg(parsed.error.issues[0].message);
    const row = { ...parsed.data, description: f.description, material: f.material, brand_id: f.brand_id || null, category_id: f.category_id || null, gender: f.gender,
      is_active: f.is_active, is_new_arrival: f.is_new_arrival, is_best_seller: f.is_best_seller, is_featured: f.is_featured };
    const res = product ? await sb.from('products').update(row).eq('id', product.id).select('id').single() : await sb.from('products').insert({ ...row, slug: slugify(f.name) }).select('id').single();
    if (res.error) return setMsg(res.error.code === '23505' ? 'SKU atau nama produk sudah dipakai.' : 'Gagal menyimpan produk.');
    if (!product) r.replace(`/admin/products/${res.data.id}`); else { setMsg('Tersimpan.'); r.refresh(); }
  }
  const flag = (k: string, l: string) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={(f as any)[k]} onChange={(e) => set(k, e.target.checked)} />{l}</label>;
  return (<form onSubmit={save} className="grid gap-3 md:grid-cols-2">
    <input required className={i} placeholder="Nama produk" value={f.name} onChange={(e) => set('name', e.target.value)} /><input required className={i} placeholder="SKU" value={f.sku} onChange={(e) => set('sku', e.target.value)} />
    <select className={i} value={f.brand_id} onChange={(e) => set('brand_id', e.target.value)}><option value="">Brand...</option>{brands.map((b) => <option key={b.id} value={b.id} className="text-black">{b.name}</option>)}</select>
    <select className={i} value={f.category_id} onChange={(e) => set('category_id', e.target.value)}><option value="">Kategori...</option>{categories.map((b) => <option key={b.id} value={b.id} className="text-black">{b.name}</option>)}</select>
    <select className={i} value={f.gender} onChange={(e) => set('gender', e.target.value)}>{['men', 'women', 'unisex', 'kids'].map((g) => <option key={g} className="text-black">{g}</option>)}</select><input className={i} placeholder="Material" value={f.material} onChange={(e) => set('material', e.target.value)} />
    <input required type="number" min={0} className={i} placeholder="Harga normal (Rp)" value={f.base_price} onChange={(e) => set('base_price', e.target.value)} /><input type="number" min={0} className={i} placeholder="Harga diskon (opsional)" value={f.discount_price} onChange={(e) => set('discount_price', e.target.value)} />
    <input type="number" min={0} className={i} placeholder="Harga modal (Rp)" value={f.cost_price} onChange={(e) => set('cost_price', e.target.value)} />
    <textarea rows={4} className={i + ' md:col-span-2'} placeholder="Deskripsi" value={f.description} onChange={(e) => set('description', e.target.value)} />
    <div className="flex flex-wrap gap-4 md:col-span-2">{flag('is_active', 'Aktif')}{flag('is_new_arrival', 'New Arrival')}{flag('is_best_seller', 'Best Seller')}{flag('is_featured', 'Featured')}</div>
    <div className="md:col-span-2"><button className="bg-accent px-6 py-2 text-sm font-semibold text-white">{product ? 'Simpan Perubahan' : 'Buat Produk'}</button>{msg && <span role="status" className="ml-3 text-sm">{msg}</span>}</div></form>);
}

export function VariantManager({ product, colors, sizes, variants }: { product: any; colors: any[]; sizes: any[]; variants: any[] }) {
  const sb = createClient(); const r = useRouter(); const [cs, setCs] = useState<string[]>([]); const [ss, setSs] = useState<string[]>([]); const [stock, setStock] = useState(10); const [msg, setMsg] = useState('');
  const tog = (a: string[], x: string, set: (v: string[]) => void) => set(a.includes(x) ? a.filter((y) => y !== x) : [...a, x]);
  async function create() {
    if (!cs.length || !ss.length) return setMsg('Pilih minimal satu warna dan satu ukuran.');
    const rows = cs.flatMap((c) => ss.map((s) => { const col = colors.find((x) => x.id === c), sz = sizes.find((x) => x.id === s);
      return { product_id: product.id, color_id: c, size_id: s, stock, sku: `${product.sku}-${col.name.slice(0, 3).toUpperCase()}-${sz.eu}` }; }));
    const { error } = await sb.from('product_variants').upsert(rows, { onConflict: 'product_id,color_id,size_id', ignoreDuplicates: true });
    setMsg(error ? 'Gagal membuat varian (SKU mungkin bentrok).' : `${rows.length} kombinasi diproses.`); r.refresh();
  }
  return (<div className="space-y-4 text-sm"><div className="flex flex-wrap gap-3">{colors.map((c) => <label key={c.id} className="flex items-center gap-1"><input type="checkbox" checked={cs.includes(c.id)} onChange={() => tog(cs, c.id, setCs)} />{c.name}</label>)}</div>
    <div className="flex flex-wrap gap-3">{sizes.map((s) => <label key={s.id} className="flex items-center gap-1"><input type="checkbox" checked={ss.includes(s.id)} onChange={() => tog(ss, s.id, setSs)} />EU {s.eu}</label>)}</div>
    <div className="flex items-center gap-2"><span>Stok awal</span><input type="number" min={0} className={i + ' w-24'} value={stock} onChange={(e) => setStock(Math.max(0, Number(e.target.value)))} /><button onClick={create} className="border px-4 py-2">Buat varian</button>{msg && <span role="status">{msg}</span>}</div>
    <ul className="divide-y dark:divide-neutral-800">{variants.map((v) => <li key={v.id} className="flex items-center justify-between py-2"><span>{v.colors?.name}, EU {v.shoe_sizes?.eu} <span className="text-neutral-500">{v.sku}</span></span>
      <span className="flex items-center gap-3"><StockEditor id={v.id} stock={v.stock} /><button className="text-xs text-red-500 underline" onClick={async () => { if (confirm('Hapus varian ini?')) { await sb.from('product_variants').delete().eq('id', v.id); r.refresh(); } }}>Hapus</button></span></li>)}</ul></div>);
}

export function ImageManager({ productId, colors, images }: { productId: string; colors: any[]; images: any[] }) {
  const sb = createClient(); const r = useRouter(); const [colorId, setColorId] = useState(colors[0]?.id ?? ''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []); if (!files.length) return; setBusy(true); setMsg('');
    try {
      let order = images.length;
      for (const file of files) { const { url } = await uploadImage(sb, 'product-images', `${productId}/${colorId || 'all'}`, file);
        const { error } = await sb.from('product_images').insert({ product_id: productId, color_id: colorId || null, image_url: url, sort_order: order, is_primary: order === 0 }); if (error) throw new Error('Gagal menyimpan data gambar.'); order++; }
      r.refresh();
    } catch (err: any) { setMsg(err.message); } setBusy(false); e.target.value = '';
  }
  async function remove(img: any) {
    if (!confirm('Hapus gambar ini?')) return; const path = img.image_url.split('/product-images/')[1];
    if (path) await sb.storage.from('product-images').remove([path]); await sb.from('product_images').delete().eq('id', img.id); r.refresh();
  }
  return (<div className="space-y-3 text-sm"><div className="flex flex-wrap items-center gap-3"><select className={i + ' w-48'} value={colorId} onChange={(e) => setColorId(e.target.value)}>{colors.map((c) => <option key={c.id} value={c.id} className="text-black">{c.name}</option>)}</select>
    <input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={busy} />{busy && <span>Mengunggah...</span>}{msg && <span role="alert" className="text-red-500">{msg}</span>}</div>
    <div className="grid grid-cols-3 gap-3 md:grid-cols-6">{images.map((m) => <div key={m.id} className="relative"><div className="relative aspect-square overflow-hidden rounded bg-neutral-100 dark:bg-neutral-900"><Image src={m.image_url} alt="" fill unoptimized className="object-cover" /></div>
      <p className="text-xs text-neutral-500">{colors.find((c) => c.id === m.color_id)?.name ?? 'semua'}</p><button onClick={() => remove(m)} className="text-xs text-red-500 underline">Hapus</button></div>)}</div></div>);
}
