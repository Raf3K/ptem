import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { OrderTimeline } from '@/components/order-timeline';
import { AdminOrderActions } from '@/components/admin-actions';
import { rupiah } from '@/lib/utils';
import { STATUS_LABEL } from '@/lib/order-status';
export const dynamic = 'force-dynamic';
export default async function AdminOrder({ params }: { params: { orderNumber: string } }) {
  const { data: o } = await createClient().from('orders').select('*,order_items(*),payments(*),shipping(*),order_status_history(*)').eq('order_number', params.orderNumber).maybeSingle();
  if (!o) notFound();
  const pay = o.payments?.[0]; const sh: any = Array.isArray(o.shipping) ? o.shipping[0] : o.shipping;
  const proof = pay?.proof_url ? (await createAdminClient().storage.from('payment-proofs').createSignedUrl(pay.proof_url, 600)).data?.signedUrl : null;
  return (<div className="space-y-6 text-sm"><h1 className="font-serif text-3xl">{o.order_number}</h1>
    <p>{STATUS_LABEL[o.status]} &middot; bayar: {pay?.method} / {pay?.status} &middot; <Link className="underline" href={`/invoice/${o.order_number}`}>Invoice</Link></p>
    <p className="text-neutral-500">{o.address.recipient_name} ({o.address.phone}), {o.address.full_address}, {o.address.city}, {o.address.province} {o.address.postal_code}</p>
    <ul className="divide-y dark:divide-neutral-800">{o.order_items.map((i: any) => <li key={i.id} className="flex justify-between py-2"><span>{i.product_name} - {i.color_name}, {i.size_label} x{i.quantity}</span><span>{rupiah(i.unit_price * i.quantity)}</span></li>)}</ul>
    <p className="text-right text-lg font-semibold">Total {rupiah(o.total)}</p>
    {proof && <div><p className="font-semibold">Bukti transfer</p><a href={proof} target="_blank" rel="noopener noreferrer" className="underline">Buka bukti (link berlaku 10 menit)</a></div>}
    <AdminOrderActions orderId={o.id} status={o.status} paymentMethod={pay?.method} hasProof={!!pay?.proof_url} courier={sh?.courier ?? ''} tracking={sh?.tracking_number ?? ''} />
    <OrderTimeline history={o.order_status_history} /></div>);
}
