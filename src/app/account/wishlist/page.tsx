import Image from 'next/image';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { RemoveWishlist } from '@/components/account-actions';
import { rupiah } from '@/lib/utils';
export const dynamic = 'force-dynamic';
export default async function WishlistPage() {
  const { data } = await createClient().from('wishlists').select('id,products(name,slug,base_price,discount_price,product_images(image_url,is_primary),product_variants(stock))').order('created_at', { ascending: false });
  return (<><h1 className="mb-6 font-serif text-3xl">Wishlist</h1>
    {!data?.length ? <p className="text-neutral-500">Wishlist masih kosong.</p> : <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{data.map((w: any) => { const p = w.products; const img = p.product_images[0]?.image_url; const stock = p.product_variants.reduce((a: number, v: any) => a + v.stock, 0);
      return (<div key={w.id} className="text-sm"><Link href={`/products/${p.slug}`}><div className="relative aspect-square overflow-hidden rounded bg-neutral-100 dark:bg-neutral-900">{img && <Image src={img} alt={p.name} fill unoptimized className="object-cover" />}</div><p className="mt-2 font-medium">{p.name}</p></Link>
        <p>{rupiah(p.discount_price ?? p.base_price)} &middot; <span className={stock ? 'text-green-600' : 'text-red-500'}>{stock ? 'Tersedia' : 'Habis'}</span></p><RemoveWishlist id={w.id} /></div>); })}</div>}</>);
}
