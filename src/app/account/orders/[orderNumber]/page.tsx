import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { OrderTimeline } from '@/components/order-timeline';
import { CancelOrderButton, ReviewForm } from '@/components/account-actions';
import { rupiah } from '@/lib/utils';
import { STATUS_LABEL } from '@/lib/order-status';
export const dynamic = 'force-dynamic';
export default async function OrderDetail({ params }: { params: { orderNumber: string } }) {
  const sb = createClient();
  const { data: o } = await sb.from('orders').select('*,order_items(*),payments(*),shipping(*),order_status_history(*)').eq('order_number', params.orderNumber).maybeSingle();
  if (!o) notFound();
  const sh: any = Array.isArray(o.shipping) ? o.shipping[0] : o.shipping; const pay = o.payments?.[0];
  const { data: rv } = await sb.from('reviews').select('product_id').eq('order_id', o.id); const done = new Set(rv?.map((r) => r.product_id));
  const toReview = o.status === 'delivered' ? Array.from(new Map(o.order_items.filter((i: any) => i.product_id && !done.has(i.product_id)).map((i: any) => [i.product_id, i])).values()) as any[] : [];
  return (<div className="space-y-6 text-sm">
    <div><h1 className="font-serif text-3xl">{o.order_number}</h1><p className="text-neutral-500">{new Date(o.created_at).toLocaleString('id-ID')} &middot; {STATUS_LABEL[o.status]} &middot; Pembayaran: {pay?.status}</p></div>
    <ul className="divide-y dark:divide-neutral-800">{o.order_items.map((i: any) => <li key={i.id} className="flex justify-between py-2"><span>{i.product_name} - {i.color_name}, {i.size_label} x{i.quantity}</span><span>{rupiah(i.unit_price * i.quantity)}</span></li>)}</ul>
    <p className="text-right text-lg font-semibold">Total {rupiah(o.total)}</p>
    <div className="rounded border p-3 dark:border-neutral-800"><p className="font-semibold">Pengiriman</p><p>{sh?.courier} {sh?.service} &middot; estimasi {sh?.estimated_days}</p><p>No. resi: {sh?.tracking_number ?? 'belum tersedia'}</p>
      <p className="text-neutral-500">{o.address.recipient_name}, {o.address.full_address}, {o.address.subdistrict}, {o.address.district}, {o.address.city}, {o.address.province} {o.address.postal_code}</p></div>
    <div><p className="mb-2 font-semibold">Pelacakan</p><OrderTimeline history={o.order_status_history} /></div>
    <div className="flex flex-wrap gap-3">{o.status === 'pending_payment' && <><Link href={`/payment/${o.order_number}`} className="bg-accent px-4 py-2 font-semibold text-white">Bayar</Link><CancelOrderButton orderId={o.id} /></>}
      <Link href={`/invoice/${o.order_number}`} className="border px-4 py-2">Invoice</Link></div>
    {toReview.map((i) => <ReviewForm key={i.product_id} orderId={o.id} productId={i.product_id} name={i.product_name} />)}</div>);
}
