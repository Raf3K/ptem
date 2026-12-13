import Image from 'next/image';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getProducts, PAGE_SIZE, type Q, type Preset } from '@/lib/catalog';
import { ProductCard } from './product-card';
import { InfiniteMore } from './infinite-more';

export async function ShopView({ q, preset, title, basePath }: { q: Q; preset?: Preset; title: string; basePath: string }) {
  const sb = createClient();
  const [{ items, total, page }, cats, brands, sizes, colors] = await Promise.all([
    getProducts(q, preset),
    sb.from('categories').select('name,slug').eq('is_active', true).order('sort_order'),
    sb.from('brands').select('name,slug').eq('is_active', true).order('name'),
    sb.from('shoe_sizes').select('eu').order('eu'),
    sb.from('colors').select('name').order('name'),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (p: number) => { const u = new URLSearchParams(Object.entries(q).filter(([k, v]) => v && k !== 'page') as [string, string][]); u.set('page', String(p)); return `${basePath}?${u}`; };
  const qsBase = new URLSearchParams([...(Object.entries(q).filter(([k, v]) => v && k !== 'page') as [string, string][]), ...(preset?.isNew ? [['preset', 'new']] : preset?.best ? [['preset', 'best']] : preset?.sale ? [['preset', 'sale']] : [])]).toString();
  const toggle = new URLSearchParams(Object.entries(q).filter(([k, v]) => v && k !== 'page' && k !== 'scroll') as [string, string][]); if (q.scroll !== '1') toggle.set('scroll', '1');
  const f = 'w-full rounded border border-neutral-300 bg-transparent px-2 py-2 text-sm dark:border-neutral-700';
  const Sel = ({ name, label, opts }: { name: string; label: string; opts: [string, string][] }) => (
    <select name={name} defaultValue={q[name] ?? ''} className={f} aria-label={label}><option value="">{label}</option>{opts.map(([v, t]) => <option key={v} value={v} className="text-black">{t}</option>)}</select>
  );
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-serif text-4xl">{title}</h1>
      <form action={basePath} className="mt-6 grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-6">
        <input name="q" defaultValue={q.q} placeholder="Cari sepatu..." className={f + ' col-span-2'} />
        <Sel name="category" label="Kategori" opts={(cats.data ?? []).map((c) => [c.slug, c.name])} />
        <Sel name="brand" label="Brand" opts={(brands.data ?? []).map((c) => [c.slug, c.name])} />
        <Sel name="gender" label="Gender" opts={[['men', 'Men'], ['women', 'Women'], ['unisex', 'Unisex'], ['kids', 'Kids']]} />
        <Sel name="size" label="Ukuran (EU)" opts={(sizes.data ?? []).map((s) => [String(s.eu), `EU ${s.eu}`])} />
        <Sel name="color" label="Warna" opts={(colors.data ?? []).map((c) => [c.name, c.name])} />
        <Sel name="rating" label="Rating" opts={[['4', '4+ bintang'], ['3', '3+ bintang']]} />
        <input name="min" type="number" min={0} defaultValue={q.min} placeholder="Harga min" className={f} />
        <input name="max" type="number" min={0} defaultValue={q.max} placeholder="Harga maks" className={f} />
        <Sel name="sort" label="Urutkan" opts={[['newest', 'Terbaru'], ['price_asc', 'Harga termurah'], ['price_desc', 'Harga tertinggi'], ['best', 'Terlaris'], ['rating', 'Rating tertinggi']]} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="stock" value="1" defaultChecked={q.stock === '1'} /> Stok tersedia</label>
        {q.scroll === '1' && <input type="hidden" name="scroll" value="1" />}
        <button className="bg-accent py-2 text-sm font-semibold text-white">Terapkan</button>
      </form>
      <p className="mt-6 flex items-center justify-between text-sm text-neutral-500"><span>{total} produk</span><Link href={`${basePath}?${toggle}`} className="underline">{q.scroll === '1' ? 'Mode halaman' : 'Mode infinite scroll'}</Link></p>
      {items.length ? (
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{items.map((p: any) => <ProductCard key={p.id} p={p} />)}</div>
      ) : (
        <div className="mt-16 text-center text-neutral-500"><Image src="/images/ui/empty-box.svg" alt="" width={160} height={128} unoptimized className="mx-auto mb-3" /><p>Tidak ada produk yang cocok.</p><Link href={basePath} className="underline">Reset filter</Link></div>
      )}
      {pages > 1 && q.scroll === '1' && <InfiniteMore qs={qsBase} startPage={page} totalPages={pages} />}
      {pages > 1 && q.scroll !== '1' && (
        <nav className="mt-10 flex justify-center gap-2 text-sm">
          {page > 1 && <Link href={href(page - 1)} className="border px-3 py-1">Sebelumnya</Link>}
          <span className="px-3 py-1">Hal. {page} / {pages}</span>
          {page < pages && <Link href={href(page + 1)} className="border px-3 py-1">Berikutnya</Link>}
        </nav>
      )}
    </div>
  );
}
