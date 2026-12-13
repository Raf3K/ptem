import { createClient } from '@/lib/supabase/server';
import { TaxonomyManager } from '@/components/admin-manage';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const { data } = await createClient().from('categories').select('*').order('sort_order');
  return <><h1 className="mb-4 font-serif text-3xl">Kategori</h1><TaxonomyManager table="categories" items={data ?? []} /></>;
}
