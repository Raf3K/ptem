import Image from 'next/image';
import Link from 'next/link';
import { rupiah } from '@/lib/utils';
import { QuickView } from './quick-view';
export type ProductCardData = { id: string; name: string; slug: string; base_price: number; discount_price: number | null; avg_rating: number; is_new_arrival: boolean; is_best_seller: boolean; brands: { name: string } | null; product_images: { image_url: string; is_primary: boolean }[] };
export function ProductCard({ p }: { p: ProductCardData }) {
  const img = (p.product_images.find((i) => i.is_primary) ?? p.product_images[0])?.image_url;
  const sale = p.discount_price && p.discount_price < p.base_price;
  const pct = sale ? Math.round((1 - p.discount_price! / p.base_price) * 100) : 0;
  return (
    <div className="group relative">
      <QuickView slug={p.slug} />
      <Link href={`/products/${p.slug}`} className="block">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-900">
        {img && <Image src={img} alt={p.name} fill unoptimized sizes="(max-width:768px) 50vw, 25vw" className="object-cover transition duration-500 group-hover:scale-105" />}
        <div className="absolute left-2 top-2 flex gap-1 text-[10px] font-semibold uppercase">
          {p.is_new_arrival && <span className="bg-black px-2 py-1 text-white">New</span>}
          {p.is_best_seller && <span className="bg-accent px-2 py-1 text-white">Best Seller</span>}
          {sale && <span className="bg-white px-2 py-1 text-black">-{pct}%</span>}
        </div>
      </div>
      <p className="mt-3 text-xs uppercase tracking-wide text-neutral-500">{p.brands?.name}</p>
      <h3 className="font-medium">{p.name}</h3>
      <p className="text-sm">{sale ? <><span className="font-semibold text-accent dark:text-red-400">{rupiah(p.discount_price!)}</span> <s className="text-neutral-400">{rupiah(p.base_price)}</s></> : rupiah(p.base_price)}</p>
    </Link>
    </div>
  );
}
