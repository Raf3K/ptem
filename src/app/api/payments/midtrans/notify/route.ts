import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { verifySignature } from '@/lib/midtrans';
import { markPaid } from '@/lib/payments';

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || !b.order_id || !verifySignature(b)) return NextResponse.json({ error: 'Signature tidak valid.' }, { status: 401 });
  const admin = createAdminClient();
  const { data: order } = await admin.from('orders').select('id,total,status').eq('order_number', b.order_id).maybeSingle();
  if (!order) return NextResponse.json({ error: 'Order tidak ditemukan.' }, { status: 404 });
  if (Math.round(Number(b.gross_amount)) !== order.total) return NextResponse.json({ error: 'Nominal tidak cocok.' }, { status: 400 });

  const s = b.transaction_status as string;
  if (s === 'settlement' || (s === 'capture' && b.fraud_status === 'accept')) {
    await markPaid(admin, order.id, b.transaction_id);
  } else if (['deny', 'cancel', 'expire', 'failure'].includes(s) && order.status === 'pending_payment') {
    await admin.rpc('_cancel_order_internal', { p_order: order.id, p_reason: `Pembayaran ${s}` });
  }
  return NextResponse.json({ ok: true });
}
