import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { rupiah } from '@/lib/utils';
import { STATUS_LABEL } from '@/lib/order-status';
export const dynamic = 'force-dynamic';
export default async function OrdersPage() {
  const { data } = await createClient().from('orders').select('order_number,created_at,total,status').order('created_at', { ascending: false });
  return (<><h1 className="mb-6 font-serif text-3xl">Pesanan Saya</h1>
    {!data?.length ? <p className="text-neutral-500">Belum ada pesanan. <Link href="/shop" className="underline">Belanja sekarang</Link></p> :
      <ul className="divide-y dark:divide-neutral-800">{data.map((o) => <li key={o.order_number}><Link href={`/account/orders/${o.order_number}`} className="flex justify-between py-4 text-sm hover:text-accent"><span><b>{o.order_number}</b><br /><span className="text-neutral-500">{new Date(o.created_at).toLocaleDateString('id-ID')}</span></span><span className="text-right">{rupiah(o.total)}<br /><span className="text-neutral-500">{STATUS_LABEL[o.status]}</span></span></Link></li>)}</ul>}</>);
}
