import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
export async function POST(req: Request) {
  const a = await requireAdmin(); if (!a) return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
  const p = z.object({ orderId: z.string().uuid(), status: z.enum(['processing', 'packed', 'shipped', 'in_transit', 'delivered']), courier: z.string().max(40).optional(), tracking: z.string().max(60).optional() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: 'Data tidak valid.' }, { status: 400 });
  const { orderId, status, courier, tracking } = p.data;
  const { data: cur } = await a.sb.from('orders').select('status').eq('id', orderId).single();
  if (!cur || ['pending_payment', 'cancelled'].includes(cur.status)) return NextResponse.json({ error: 'Status pesanan tidak dapat diubah.' }, { status: 400 });
  const ship: Record<string, unknown> = {};
  if (courier) ship.courier = courier; if (tracking) ship.tracking_number = tracking;
  if (status === 'shipped') ship.shipped_at = new Date().toISOString(); if (status === 'delivered') ship.delivered_at = new Date().toISOString();
  if (Object.keys(ship).length) await a.sb.from('shipping').update(ship).eq('order_id', orderId);
  const { error } = await a.sb.from('orders').update({ status }).eq('id', orderId); // trigger: riwayat + notifikasi ke customer
  return error ? NextResponse.json({ error: 'Gagal mengubah status.' }, { status: 500 }) : NextResponse.json({ ok: true });
}
