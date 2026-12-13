import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { CustomerToggle } from '@/components/admin-people';
import { rupiah } from '@/lib/utils';
export const dynamic = 'force-dynamic';
export default async function Customers({ searchParams }: { searchParams: { q?: string } }) {
  const q = (searchParams.q ?? '').replace(/[%,()]/g, ' ').trim();
  let query: any = createClient().from('profiles').select('id,full_name,email,phone,created_at,is_active,orders(total,status)').eq('role', 'customer').order('created_at', { ascending: false }).limit(200);
  if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%`);
  const { data } = await query;
  return (<><div className="mb-4 flex items-center justify-between"><h1 className="font-serif text-3xl">Pelanggan</h1><form><input name="q" defaultValue={q} placeholder="Cari nama / email" className="rounded border border-neutral-300 bg-transparent px-3 py-1 text-sm dark:border-neutral-700" /></form></div>
    <ul className="divide-y text-sm dark:divide-neutral-800">{data?.map((p: any) => { const ok = p.orders.filter((o: any) => !['pending_payment', 'cancelled'].includes(o.status));
      return (<li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><Link href={`/admin/customers/${p.id}`} className="hover:text-accent"><b>{p.full_name ?? '(tanpa nama)'}</b> <span className="text-neutral-500">{p.email}</span></Link>
        <span>{ok.length} pesanan &middot; {rupiah(ok.reduce((a: number, o: any) => a + o.total, 0))}</span><span className={p.is_active ? '' : 'text-red-500'}>{p.is_active ? 'Aktif' : 'Nonaktif'}</span><CustomerToggle id={p.id} active={p.is_active} /></li>); })}</ul>
    {!data?.length && <p className="text-neutral-500">Tidak ada pelanggan.</p>}</>);
}
