import { createClient } from '@/lib/supabase/server';
import { BannerManager } from '@/components/admin-content';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const { data } = await createClient().from('banners').select('*').order('sort_order');
  return <><h1 className="mb-4 font-serif text-3xl">Banner</h1><BannerManager banners={data ?? []} /></>;
}
