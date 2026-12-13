import type { Metadata } from 'next';
import { ShopView } from '@/components/shop-view';
export const metadata: Metadata = { title: 'New Arrivals' };
export default function Page({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  return <ShopView q={searchParams} preset={{ isNew: true }} title="New Arrivals" basePath="/new-arrivals" />;
}
