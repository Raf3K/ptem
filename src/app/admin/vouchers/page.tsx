import { createClient } from '@/lib/supabase/server';
import { VoucherManager } from '@/components/admin-manage';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const { data } = await createClient().from('vouchers').select('*').order('created_at', { ascending: false });
  return <><h1 className="mb-4 font-serif text-3xl">Voucher</h1><VoucherManager items={data ?? []} /></>;
}
