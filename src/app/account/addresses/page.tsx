import { createClient } from '@/lib/supabase/server';
import { AddressManager } from '@/components/account-actions';
export const dynamic = 'force-dynamic';
export default async function AddressesPage() {
  const { data } = await createClient().from('addresses').select('*').order('is_default', { ascending: false }).order('created_at');
  return <><h1 className="mb-6 font-serif text-3xl">Alamat Saya</h1><AddressManager addresses={data ?? []} /></>;
}
