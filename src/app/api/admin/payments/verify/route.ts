import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { markPaid } from '@/lib/payments';
export async function POST(req: Request) {
  const a = await requireAdmin(); if (!a) return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
  const p = z.object({ orderId: z.string().uuid(), approve: z.boolean() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: 'Data tidak valid.' }, { status: 400 });
  const admin = createAdminClient(); const { data: o } = await admin.from('orders').select('id,user_id,order_number,status').eq('id', p.data.orderId).single();
  if (!o || o.status !== 'pending_payment') return NextResponse.json({ error: 'Pesanan tidak menunggu pembayaran.' }, { status: 400 });
  const stamp = { verified_by: a.user.id, verified_at: new Date().toISOString() };
  if (p.data.approve) { await markPaid(admin, o.id, 'MANUAL'); await admin.from('payments').update(stamp).eq('order_id', o.id); }
  else {
    await admin.from('payments').update({ ...stamp, proof_url: null }).eq('order_id', o.id);
    if (o.user_id) await admin.from('notifications').insert({ user_id: o.user_id, type: 'payment', title: 'Bukti transfer ditolak', message: `Bukti pembayaran ${o.order_number} tidak valid. Silakan unggah ulang.`, link: `/payment/${o.order_number}` });
  }
  return NextResponse.json({ ok: true });
}
