import type { Metadata } from 'next';
import { ShopView } from '@/components/shop-view';
export const metadata: Metadata = { title: 'Best Sellers' };
export default function Page({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  return <ShopView q={searchParams} preset={{ best: true }} title="Best Sellers" basePath="/best-sellers" />;
}
