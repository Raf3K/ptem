import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { rupiah } from '@/lib/utils';
import { STATUS_LABEL } from '@/lib/order-status';
export const dynamic = 'force-dynamic';
export default async function AdminOrders({ searchParams: q }: { searchParams: Record<string, string | undefined> }) {
  let query = createClient().from('orders').select('order_number,created_at,total,status,payment_status,address').order('created_at', { ascending: false }).limit(100);
  if (q.status && STATUS_LABEL[q.status]) query = query.eq('status', q.status as any);
  if (q.from) query = query.gte('created_at', q.from); if (q.to) query = query.lte('created_at', q.to + 'T23:59:59');
  const { data } = await query; const f = 'rounded border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-neutral-700';
  return (<><h1 className="mb-4 font-serif text-3xl">Pesanan</h1>
    <form className="mb-4 flex flex-wrap gap-2"><select name="status" defaultValue={q.status ?? ''} className={f}><option value="">Semua status</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k} className="text-black">{v}</option>)}</select><input type="date" name="from" defaultValue={q.from} className={f} /><input type="date" name="to" defaultValue={q.to} className={f} /><button className="border px-3 text-sm">Filter</button></form>
    <ul className="divide-y text-sm dark:divide-neutral-800">{data?.map((o: any) => <li key={o.order_number}><Link href={`/admin/orders/${o.order_number}`} className="flex flex-wrap justify-between gap-2 py-3 hover:text-accent"><span><b>{o.order_number}</b> {o.address?.recipient_name}</span><span>{STATUS_LABEL[o.status]}</span><span>{rupiah(o.total)}</span></Link></li>)}</ul>
    {!data?.length && <p className="text-neutral-500">Tidak ada pesanan.</p>}</>);
}
