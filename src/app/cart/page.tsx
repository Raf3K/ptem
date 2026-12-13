'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useCart } from '@/lib/cart-store';
import { rupiah } from '@/lib/utils';
export default function CartPage() {
  const { lines, setQty, remove } = useCart(); const [m, setM] = useState(false); useEffect(() => setM(true), []);
  if (!m) return <div className="mx-auto h-64 max-w-4xl px-4 py-10 animate-pulse" />;
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-serif text-4xl">Keranjang</h1>
      {!lines.length ? <div className="mt-10 text-center text-neutral-500"><Image src="/images/ui/empty-box.svg" alt="" width={160} height={128} unoptimized className="mx-auto mb-3" /><p>Keranjangmu masih kosong.</p><Link href="/shop" className="underline">Mulai belanja</Link></div> : <>
        <ul className="mt-6 divide-y dark:divide-neutral-800">{lines.map((l) => (
          <li key={l.variantId} className="flex gap-4 py-4">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded bg-neutral-100 dark:bg-neutral-900">{l.image && <Image src={l.image} alt={l.name} fill unoptimized className="object-cover" />}</div>
            <div className="flex-1 text-sm">
              <Link href={`/products/${l.slug}`} className="font-medium">{l.name}</Link>
              <p className="text-neutral-500">{l.color} &middot; {l.size}</p><p>{rupiah(l.price)}</p>
              <div className="mt-2 flex items-center gap-3"><button className="border px-2" onClick={() => setQty(l.variantId, l.qty - 1)}>-</button><span>{l.qty}</span><button className="border px-2" onClick={() => setQty(l.variantId, l.qty + 1)}>+</button>
                <button aria-label="Hapus" onClick={() => confirm('Hapus item ini dari keranjang?') && remove(l.variantId)} className="ml-3 text-neutral-500"><Trash2 className="h-4 w-4" /></button></div>
            </div>
            <p className="font-semibold">{rupiah(l.price * l.qty)}</p>
          </li>))}</ul>
        <div className="mt-6 flex items-center justify-between border-t pt-6 dark:border-neutral-800"><span>Subtotal</span><span className="text-xl font-semibold">{rupiah(subtotal)}</span></div>
        <p className="mt-1 text-xs text-neutral-500">Voucher dan ongkir dihitung saat checkout. Harga final dikonfirmasi server.</p>
        <div className="mt-6 flex gap-3"><Link href="/shop" className="border px-6 py-3 text-sm">Lanjut Belanja</Link><Link href="/checkout" className="bg-accent px-6 py-3 text-sm font-semibold text-white">Checkout</Link></div></>}
    </div>
  );
}
