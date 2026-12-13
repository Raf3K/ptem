import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PaymentActions } from '@/components/payment-actions';
import { midtransEnabled } from '@/lib/midtrans';
import { rupiah } from '@/lib/utils';
export const dynamic = 'force-dynamic';
const LABEL: Record<string, string> = { pending_payment: 'Menunggu pembayaran', paid: 'Pembayaran berhasil', processing: 'Pesanan diproses', packed: 'Pesanan dikemas', shipped: 'Pesanan dikirim', in_transit: 'Dalam perjalanan', delivered: 'Pesanan diterima', cancelled: 'Pesanan dibatalkan' };
export default async function PaymentPage({ params }: { params: { orderNumber: string } }) {
  const sb = createClient();
  const { data: o } = await sb.from('orders').select('*,order_items(*),payments(*)').eq('order_number', params.orderNumber).maybeSingle();
  if (!o) notFound();
  const pay = o.payments?.[0]; const { data: s } = await sb.from('site_settings').select('value').eq('key', 'bank_accounts').maybeSingle();
  const pending = o.status === 'pending_payment';
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-serif text-4xl">Pesanan {o.order_number}</h1>
      <p className="mt-2">Status: <b>{LABEL[o.status]}</b></p>
      <ul className="mt-6 divide-y text-sm dark:divide-neutral-800">{o.order_items.map((i: any) => <li key={i.id} className="flex justify-between py-2"><span>{i.product_name} - {i.color_name}, {i.size_label} x{i.quantity}</span><span>{rupiah(i.unit_price * i.quantity)}</span></li>)}</ul>
      <div className="mt-4 space-y-1 text-sm"><p className="flex justify-between"><span>Subtotal</span>{rupiah(o.subtotal)}</p><p className="flex justify-between"><span>Diskon</span>-{rupiah(o.discount_amount)}</p><p className="flex justify-between"><span>Ongkir</span>{rupiah(o.shipping_cost)}</p><p className="flex justify-between text-lg font-semibold"><span>Total</span>{rupiah(o.total)}</p></div>
      {pending && pay?.method === 'bank_transfer' && <section className="mt-8 rounded border p-4 text-sm dark:border-neutral-800"><p className="font-semibold">Transfer ke salah satu rekening:</p>
        {(s?.value as any[] ?? []).map((b) => <p key={b.account_number}>{b.bank} {b.account_number} a.n. {b.account_name}</p>)}
        <p className="mt-2 text-neutral-500">{pay.proof_url ? 'Bukti sudah dikirim, menunggu verifikasi admin.' : 'Unggah bukti setelah transfer.'}</p>
        <PaymentActions orderNumber={o.order_number} mode="bank" mockEnabled={false} /></section>}
      {pending && pay && !['bank_transfer', 'cod'].includes(pay.method) && <PaymentActions orderNumber={o.order_number} mode="gateway" payUrl={pay.gateway_payload?.redirect_url} mockEnabled={!midtransEnabled() && process.env.NODE_ENV !== 'production'} />}
      {pay?.method === 'cod' && <p className="mt-6 text-sm">Pesanan COD diproses. Siapkan pembayaran saat kurir tiba.</p>}
    </div>
  );
}
