import { createHash, timingSafeEqual } from 'crypto';
export const midtransEnabled = () => !!process.env.MIDTRANS_SERVER_KEY;
const ENABLED: Record<string, string[]> = {
  virtual_account: ['bca_va', 'bni_va', 'bri_va', 'permata_va', 'other_va'],
  qris: ['qris', 'gopay'], ewallet: ['gopay', 'shopeepay'], card: ['credit_card'],
};
export async function createSnap(o: { orderNumber: string; total: number; method: string; name: string; email?: string | null; phone?: string }) {
  const key = process.env.MIDTRANS_SERVER_KEY!;
  const url = process.env.MIDTRANS_IS_PRODUCTION === 'true' ? 'https://app.midtrans.com/snap/v1/transactions' : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: 'Basic ' + Buffer.from(key + ':').toString('base64') },
    body: JSON.stringify({
      transaction_details: { order_id: o.orderNumber, gross_amount: o.total },
      enabled_payments: ENABLED[o.method],
      customer_details: { first_name: o.name, email: o.email ?? undefined, phone: o.phone },
      expiry: { unit: 'hours', duration: 24 },
      callbacks: { finish: `${process.env.NEXT_PUBLIC_SITE_URL}/payment/${o.orderNumber}` },
    }),
  });
  if (!res.ok) throw new Error('Midtrans error ' + res.status);
  return (await res.json()) as { token: string; redirect_url: string };
}
export function verifySignature(b: { order_id: string; status_code: string; gross_amount: string; signature_key: string }) {
  const expected = createHash('sha512').update(b.order_id + b.status_code + b.gross_amount + process.env.MIDTRANS_SERVER_KEY).digest('hex');
  const a = Buffer.from(expected), c = Buffer.from(String(b.signature_key ?? ''));
  return a.length === c.length && timingSafeEqual(a, c);
}
