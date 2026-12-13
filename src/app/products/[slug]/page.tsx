import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { ProductPurchase } from '@/components/product-purchase';
import { ProductCard } from '@/components/product-card';
import { CARD_SELECT } from '@/lib/catalog';
import { CompareButton, RecentlyViewed, TrackView } from '@/components/product-extras';
export const revalidate = 30;
const SELECT = '*,brands(name,slug),categories(name,slug),product_images(image_url,color_id,sort_order,is_primary),product_variants(id,color_id,size_id,stock,price_override,sku,colors(name,hex_code),shoe_sizes(eu,us,uk))';
const load = (slug: string) => createClient().from('products').select(SELECT).eq('slug', slug).eq('is_active', true).maybeSingle();

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { data: p } = await load(params.slug);
  if (!p) return { title: 'Produk tidak ditemukan' };
  const img = p.product_images?.[0]?.image_url;
  return { title: p.name, description: (p.description ?? '').slice(0, 155), openGraph: { title: p.name, images: img ? [img] : [] } };
}

export default async function ProductPage({ params, searchParams }: { params: { slug: string }; searchParams: { rating?: string; photos?: string; sort?: string } }) {
  const { data: p } = await load(params.slug);
  if (!p) notFound();
  const sb = createClient();
  const rate = ['1', '2', '3', '4', '5'].includes(searchParams.rating ?? '') ? Number(searchParams.rating) : null; const sort = ['oldest', 'high', 'low'].includes(searchParams.sort ?? '') ? searchParams.sort! : 'newest';
  let rq: any = sb.from('reviews_public').select('*').eq('product_id', p.id);
  if (rate) rq = rq.eq('rating', rate); if (searchParams.photos === '1') rq = rq.neq('photos', '{}');
  rq = sort === 'high' ? rq.order('rating', { ascending: false }) : sort === 'low' ? rq.order('rating', { ascending: true }) : rq.order('created_at', { ascending: sort === 'oldest' });
  const rhref = (o: Record<string, string | null>) => { const u = new URLSearchParams(Object.entries({ rating: rate ? String(rate) : null, photos: searchParams.photos ?? null, sort: sort === 'newest' ? null : sort, ...o }).filter(([, v]) => v) as [string, string][]); return `/products/${p.slug}${u.size ? `?${u}` : ''}#reviews`; };
  const [reviews, related] = await Promise.all([
    rq.limit(20),
    sb.from('products').select(CARD_SELECT).eq('is_active', true).eq('category_id', p.category_id).neq('id', p.id).limit(4),
  ]);
  const { data: fl } = await sb.from('flash_sale_items').select('sale_price,stock_limit,sold,flash_sales!inner(is_active,start_at,end_at)').eq('product_id', p.id).eq('flash_sales.is_active', true).lte('flash_sales.start_at', new Date().toISOString()).gte('flash_sales.end_at', new Date().toISOString()).limit(1).maybeSingle();
  if (fl && fl.sold < fl.stock_limit) (p as any).flash = { sale_price: fl.sale_price };
  const inStock = p.product_variants.some((v: any) => v.stock > 0);
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.sku, description: p.description,
    image: p.product_images.map((i: any) => i.image_url), brand: { '@type': 'Brand', name: p.brands?.name },
    offers: { '@type': 'Offer', priceCurrency: 'IDR', price: p.discount_price ?? p.base_price, availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
    ...(p.review_count > 0 && { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.avg_rating, reviewCount: p.review_count } }),
  };
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <TrackView item={{ id: p.id, slug: p.slug, name: p.name, price: (p as any).flash?.sale_price ?? p.discount_price ?? p.base_price, image: (p.product_images.find((i: any) => i.is_primary) ?? p.product_images[0])?.image_url }} />
      <ProductPurchase p={p} />
      <CompareButton item={{ id: p.id, slug: p.slug, name: p.name }} />
      <section id="reviews" className="mt-16">
        <h2 className="font-serif text-2xl">Ulasan ({p.review_count}) &middot; {Number(p.avg_rating).toFixed(1)} / 5</h2>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <Link href={rhref({ rating: null })} className={`border px-3 py-1 ${!rate ? 'bg-accent text-white' : ''}`}>Semua</Link>
          {[5, 4, 3, 2, 1].map((n) => <Link key={n} href={rhref({ rating: String(n) })} className={`border px-3 py-1 ${rate === n ? 'bg-accent text-white' : ''}`}>{n} ★</Link>)}
          <Link href={rhref({ photos: searchParams.photos === '1' ? null : '1' })} className={`border px-3 py-1 ${searchParams.photos === '1' ? 'bg-accent text-white' : ''}`}>Dengan foto</Link>
          <span className="mx-2 text-neutral-400">|</span>
          {[['newest', 'Terbaru'], ['oldest', 'Terlama'], ['high', 'Rating tertinggi'], ['low', 'Rating terendah']].map(([k, l]) => <Link key={k} href={rhref({ sort: k === 'newest' ? null : k })} className={sort === k ? 'underline' : 'text-neutral-500'}>{l}</Link>)}
        </div>
        {reviews.data?.length ? <ul className="mt-4 space-y-4">{reviews.data.map((r: any) => (
          <li key={r.id} className="border-b pb-4 text-sm dark:border-neutral-800">
            <p className="font-semibold">{r.author_name} {r.is_verified_purchase && <span className="ml-2 text-xs text-green-600">Verified Purchase</span>}</p>
            <p>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)} <span className="text-neutral-500">{new Date(r.created_at).toLocaleDateString('id-ID')}</span></p>
            <p className="mt-1">{r.comment}</p>
            {r.photos?.length > 0 && <div className="mt-2 flex gap-2">{r.photos.map((u: string) => <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="relative h-16 w-16 overflow-hidden rounded"><Image src={u} alt="Foto ulasan" fill unoptimized className="object-cover" /></a>)}</div>}
          </li>))}</ul> : <p className="mt-4 text-neutral-500">Belum ada ulasan untuk filter ini.</p>}
      </section>
      {!!related.data?.length && <section className="mt-16"><h2 className="mb-4 font-serif text-2xl">Produk Terkait</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{related.data.map((r: any) => <ProductCard key={r.id} p={r} />)}</div></section>}
      <RecentlyViewed excludeId={p.id} />
    </div>
  );
}
