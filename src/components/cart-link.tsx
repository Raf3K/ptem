'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '@/lib/cart-store';
export function CartLink() {
  const n = useCart((s) => s.lines.reduce((a, l) => a + l.qty, 0)); const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return <Link href="/cart" aria-label="Keranjang" className="relative"><ShoppingBag className="h-5 w-5" />{m && n > 0 && <span className="absolute -right-2 -top-2 rounded-full bg-accent px-1.5 text-[10px] text-white">{n}</span>}</Link>;
}
