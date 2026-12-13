import Image from 'next/image';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Countdown } from '@/components/countdown';
import { ProductCard, type ProductCardData } from '@/components/product-card';
const SELECT = 'id,name,slug,base_price,discount_price,avg_rating,is_new_arrival,is_best_seller,brands(name),product_images(image_url,is_primary)';
export const revalidate = 60;
export default async function Home() {
  const sb = createClient();
  const nowIso = new Date().toISOString();
  const [banner, cats, news, best, flash, brands] = await Promise.all([
    sb.from('banners').select('*').eq('position', 'hero').order('sort_order').limit(1).maybeSingle(),
    sb.from('categories').select('name,slug,image_url').eq('is_active', true).order('sort_order'),
    sb.from('products').select(SELECT).eq('is_active', true).eq('is_new_arrival', true).limit(8),
    sb.from('products').select(SELECT).eq('is_active', true).eq('is_best_seller', true).order('sold_count', { ascending: false }).limit(8),
    sb.from('flash_sales').select(`id,name,end_at,flash_sale_items(sale_price,stock_limit,sold,products(${SELECT}))`).eq('is_active', true).lte('start_at', nowIso).gte('end_at', nowIso).order('end_at').limit(1).maybeSingle(),
    sb.from('brands').select('name,slug,logo_url').eq('is_active', true).order('name'),
  ]);
  const flashItems = ((flash.data as any)?.flash_sale_items ?? []).filter((i: any) => i.products && i.sold < i.stock_limit).map((i: any) => ({ ...i.products, discount_price: i.sale_price }));
  const Grid = ({ title, href, items }: { title: string; href: string; items: ProductCardData[] | null }) => (
    <section className="mx-auto mt-20 max-w-7xl px-4">
      <div className="mb-6 flex items-end justify-between"><h2 className="font-serif text-3xl">{title}</h2><Link href={href} className="text-sm underline">Lihat semua</Link></div>
      {items?.length ? <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div> : <p className="text-neutral-500">Belum ada produk.</p>}
    </section>
  );
  return (
    <>
      <section className="relative flex min-h-[70vh] items-center justify-center bg-neutral-950 bg-cover bg-center text-white" style={banner.data ? { backgroundImage: `linear-gradient(#0008,#000a),url(${banner.data.image_url})` } : undefined}>
        <div className="px-4 text-center">
          <h1 className="font-serif text-5xl md:text-7xl">{banner.data?.title ?? 'BLACK LOVE'}</h1>
          <p className="mt-4 text-neutral-300">{banner.data?.subtitle ?? 'Step into the dark.'}</p>
          <div className="mt-8 flex justify-center gap-3">
            <Link href="/shop" className="bg-white px-6 py-3 text-sm font-semibold text-black">Shop Now</Link>
            <Link href="/shop?sort=newest" className="border border-white px-6 py-3 text-sm font-semibold">Explore Collection</Link>
          </div>
        </div>
      </section>
      <section className="mx-auto mt-16 grid max-w-7xl grid-cols-2 gap-4 px-4 md:grid-cols-4 lg:grid-cols-7">
        {cats.data?.map((c) => (
          <Link key={c.slug} href={`/shop?category=${c.slug}`} className="group overflow-hidden rounded-lg border border-neutral-200 text-center text-sm font-medium hover:border-accent dark:border-neutral-800">
            <div className="relative aspect-square bg-neutral-100 dark:bg-neutral-900">{c.image_url && <Image src={c.image_url} alt="" fill unoptimized sizes="200px" className="object-cover transition duration-500 group-hover:scale-105" />}</div>
            <span className="block p-2">{c.name}</span>
          </Link>
        ))}
      </section>
      {flashItems.length > 0 && (
        <section className="mx-auto mt-20 max-w-7xl px-4">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-2"><h2 className="font-serif text-3xl text-accent dark:text-red-400">{(flash.data as any).name}</h2><div className="text-sm">Berakhir dalam <Countdown endAt={(flash.data as any).end_at} /></div></div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{flashItems.map((p: any) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      )}
      <Grid title="New Arrivals" href="/new-arrivals" items={news.data as unknown as ProductCardData[]} />
      <Grid title="Best Sellers" href="/best-sellers" items={best.data as unknown as ProductCardData[]} />
      {!!brands.data?.length && (
        <section className="mx-auto mt-20 max-w-7xl px-4">
          <h2 className="mb-6 font-serif text-3xl">Brand Pilihan</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{brands.data.map((b) => (
            <Link key={b.slug} href={`/shop?brand=${b.slug}`} className="relative block aspect-[5/2] overflow-hidden rounded-lg transition hover:opacity-80">
              {b.logo_url ? <Image src={b.logo_url} alt={b.name} fill unoptimized className="object-cover" /> : <span className="flex h-full items-center justify-center border">{b.name}</span>}
            </Link>))}</div>
        </section>
      )}
    </>
  );
}
