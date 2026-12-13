import { createClient } from '@/lib/supabase/server';
import { TaxonomyManager } from '@/components/admin-manage';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const { data } = await createClient().from('brands').select('*').order('name');
  return <><h1 className="mb-4 font-serif text-3xl">Brand</h1><TaxonomyManager table="brands" items={data ?? []} /></>;
}
