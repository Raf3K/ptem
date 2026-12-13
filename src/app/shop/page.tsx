import type { Metadata } from 'next';
import { ShopView } from '@/components/shop-view';
export const metadata: Metadata = { title: 'Shop' };
export default function Page({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  return <ShopView q={searchParams}  title="Shop" basePath="/shop" />;
}
