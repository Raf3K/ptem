import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PrintButton } from '@/components/account-actions';
import { rupiah } from '@/lib/utils';
export const dynamic = 'force-dynamic';
export default async function Invoice({ params }: { params: { orderNumber: string } }) {
  const { data: o } = await createClient().from('orders').select('*,order_items(*)').eq('order_number', params.orderNumber).maybeSingle();
  if (!o) notFound();
  return (<div className="mx-auto max-w-2xl bg-white p-8 text-sm text-black"><div className="flex justify-between"><h1 className="font-serif text-2xl font-bold">BLACK LOVE</h1><PrintButton /></div>
    <p className="mt-4">Invoice <b>{o.order_number}</b> &middot; {new Date(o.created_at).toLocaleDateString('id-ID')}</p>
    <p className="mt-2">{o.address.recipient_name}<br />{o.address.full_address}, {o.address.city} {o.address.postal_code}</p>
    <table className="mt-6 w-full"><tbody>{o.order_items.map((i: any) => <tr key={i.id} className="border-b"><td className="py-1">{i.product_name} ({i.color_name}, {i.size_label})</td><td>x{i.quantity}</td><td className="text-right">{rupiah(i.unit_price * i.quantity)}</td></tr>)}</tbody></table>
    <div className="mt-4 space-y-1 text-right"><p>Subtotal {rupiah(o.subtotal)}</p><p>Diskon -{rupiah(o.discount_amount)}</p><p>Ongkir {rupiah(o.shipping_cost)}</p><p className="text-lg font-bold">Total {rupiah(o.total)}</p><p>Status bayar: {o.payment_status}</p></div></div>);
}
