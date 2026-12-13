'use client';
import { useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { rupiah } from '@/lib/utils';
import { useCart } from '@/lib/cart-store';
import { SizeGuide } from './size-guide';
import { createClient } from '@/lib/supabase/client';

export function ProductPurchase({ p }: { p: any }) {
  const sb = createClient(); const router = useRouter(); const add = useCart((s) => s.add);
  const variants: any[] = p.product_variants;
  const colors: any[] = useMemo(() => Array.from(new Map(variants.map((v) => [v.color_id, { id: v.color_id, ...v.colors }])).values()), [variants]);
  const [colorId, setColorId] = useState<string>((colors.find((c) => variants.some((v) => v.color_id === c.id && v.stock > 0)) ?? colors[0])?.id);
  const [sizeId, setSizeId] = useState<string | null>(null);
  const [unit, setUnit] = useState<'eu' | 'us' | 'uk'>('eu');
  const [qty, setQty] = useState(1); const [msg, setMsg] = useState(''); const [foot, setFoot] = useState(''); const [zoom, setZoom] = useState('50% 50%');
  const sizes = variants.filter((v) => v.color_id === colorId).sort((a, b) => a.shoe_sizes.eu - b.shoe_sizes.eu);
  const variant = sizes.find((v) => v.size_id === sizeId);
  const color = colors.find((c) => c.id === colorId);
  const base = variant?.price_override ?? p.base_price;
  const price0 = p.discount_price && p.discount_price < base ? p.discount_price : base;
  const price = p.flash && p.flash.sale_price < price0 ? p.flash.sale_price : price0;
  const imgs: any[] = [...p.product_images].filter((i) => i.color_id === colorId).sort((a, b) => a.sort_order - b.sort_order);
  const gallery = imgs.length ? imgs : p.product_images;
  const [active, setActive] = useState(0);
  const soldOut = variants.every((v) => v.stock === 0);
  const rec = Number(foot) > 0 ? Math.round((Number(foot) + 1.5) * 1.5) : null;

  function pickColor(id: string) { setColorId(id); setSizeId(null); setQty(1); setActive(0); setMsg(''); }
  function addToCart(buyNow: boolean) {
    if (!variant) return setMsg('Pilih warna dan ukuran terlebih dahulu.');
    if (variant.stock < 1) return setMsg('Stok ukuran ini habis.');
    add({ variantId: variant.id, productId: p.id, slug: p.slug, name: p.name, image: gallery[0]?.image_url, color: color.name, size: `EU ${variant.shoe_sizes.eu}`, price, qty, stock: variant.stock });
    if (buyNow) router.push('/checkout'); else setMsg('Ditambahkan ke keranjang.');
  }
  async function saveForUser(table: 'wishlists' | 'stock_alerts') {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return router.push(`/login?next=/products/${p.slug}`);
    const row: any = table === 'wishlists' ? { user_id: user.id, product_id: p.id } : { user_id: user.id, product_id: p.id, variant_id: variant?.id ?? null, type: 'back_in_stock' };
    const { error } = await sb.from(table).insert(row);
    setMsg(error && error.code !== '23505' ? 'Gagal menyimpan. Coba lagi.' : table === 'wishlists' ? 'Disimpan ke wishlist.' : 'Kami akan memberi tahu saat stok tersedia.');
  }
  const chip = (on: boolean, off?: boolean) => `rounded border px-3 py-2 text-sm ${on ? 'border-accent bg-accent text-white' : 'border-neutral-300 dark:border-neutral-700'} ${off ? 'cursor-not-allowed line-through opacity-40' : ''}`;
  return (
    <div className="grid gap-10 md:grid-cols-2">
      <div>
        <div className="relative aspect-square cursor-zoom-in overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-900"
          onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }} onMouseLeave={() => setZoom('50% 50%')}>
          {gallery[active] && <Image src={gallery[active].image_url} alt={p.name} fill unoptimized priority className="object-cover transition-transform duration-200 hover:scale-150" style={{ transformOrigin: zoom }} />}
        </div>
        <div className="mt-3 flex gap-2">{gallery.map((i: any, n: number) => <button key={i.image_url} onClick={() => setActive(n)} className={`relative h-16 w-16 overflow-hidden rounded border ${n === active ? 'border-accent' : 'border-transparent'}`}><Image src={i.image_url} alt="" fill unoptimized className="object-cover" /></button>)}</div>
      </div>
      <div>
        <p className="text-xs uppercase tracking-wide text-neutral-500">{p.brands?.name} &middot; SKU {p.sku}</p>
        <h1 className="mt-1 font-serif text-4xl">{p.name}</h1>
        <p className="mt-2 text-2xl">{price < base ? <><span className="text-accent dark:text-red-400">{rupiah(price)}</span> <s className="text-base text-neutral-400">{rupiah(base)}</s> <span className="text-sm">-{Math.round((1 - price / base) * 100)}%</span></> : rupiah(base)}</p>
        <p className="mt-4 text-sm text-neutral-600 dark:text-neutral-400">{p.description}</p>
        {p.material && <p className="mt-2 text-sm">Material: {p.material}</p>}
        <p className="mt-6 text-sm font-semibold">Warna: {color?.name}</p>
        <div className="mt-2 flex gap-2">{colors.map((c) => <button key={c.id} aria-label={c.name} onClick={() => pickColor(c.id)} style={{ background: c.hex_code }} className={`h-9 w-9 rounded-full border-2 ${c.id === colorId ? 'border-accent ring-2 ring-accent/40' : 'border-neutral-400'}`} />)}</div>
        <div className="mt-6 flex items-center justify-between"><p className="text-sm font-semibold">Ukuran <SizeGuide /></p>
          <div className="flex gap-1 text-xs">{(['eu', 'us', 'uk'] as const).map((u) => <button key={u} onClick={() => setUnit(u)} className={chip(unit === u)}>{u.toUpperCase()}</button>)}</div></div>
        <div className="mt-2 flex flex-wrap gap-2">{sizes.map((v) => <button key={v.id} disabled={v.stock === 0} onClick={() => { setSizeId(v.size_id); setQty(1); setMsg(''); }} className={chip(v.size_id === sizeId, v.stock === 0)}>{v.shoe_sizes[unit]}</button>)}</div>
        <div className="mt-3 flex items-center gap-2 text-sm"><input type="number" min={15} max={35} step={0.1} value={foot} onChange={(e) => setFoot(e.target.value)} placeholder="Panjang kaki (cm)" className="w-44 rounded border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-700" />
          {rec && <span>Rekomendasi: <b>EU {rec}</b></span>}</div>
        {variant && <p className="mt-3 text-sm text-neutral-500">{variant.stock <= 5 ? `Sisa ${variant.stock} pasang` : 'Stok tersedia'}</p>}
        <div className="mt-4 flex items-center gap-3"><span className="text-sm">Jumlah</span>
          <button className="border px-3" onClick={() => setQty(Math.max(1, qty - 1))}>-</button><span>{qty}</span>
          <button className="border px-3" onClick={() => setQty(Math.min(variant?.stock ?? 1, qty + 1))}>+</button></div>
        <div className="mt-6 flex flex-wrap gap-3">
          {soldOut ? <button onClick={() => saveForUser('stock_alerts')} className="bg-accent px-6 py-3 text-sm font-semibold text-white">Beritahu saat stok tersedia</button> : <>
            <button onClick={() => addToCart(false)} className="bg-accent px-6 py-3 text-sm font-semibold text-white">Tambah ke Keranjang</button>
            <button onClick={() => addToCart(true)} className="border border-current px-6 py-3 text-sm font-semibold">Beli Sekarang</button></>}
          <button aria-label="Wishlist" onClick={() => saveForUser('wishlists')} className="border px-3"><Heart className="h-5 w-5" /></button>
        </div>
        {msg && <p role="status" className="mt-3 text-sm">{msg}</p>}
        <ul className="mt-8 space-y-1 border-t pt-4 text-sm text-neutral-500 dark:border-neutral-800"><li>Pengiriman ke seluruh Indonesia, estimasi 2-7 hari kerja.</li><li>Retur 7 hari untuk barang cacat atau salah kirim.</li><li>Garansi 30 hari cacat produksi.</li></ul>
      </div>
    </div>
  );
}
