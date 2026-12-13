import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { markPaid } from '@/lib/payments';
import { midtransEnabled } from '@/lib/midtrans';
// Simulasi pembayaran: hanya aktif di development DAN bila Midtrans belum dikonfigurasi.
export async function POST(req: Request) {
  if (process.env.NODE_ENV === 'production' || midtransEnabled()) return NextResponse.json({ error: 'Tidak tersedia.' }, { status: 404 });
  const { data: { user } } = await createClient().auth.getUser();
  if (!user) return NextResponse.json({ error: 'Silakan masuk.' }, { status: 401 });
  const { orderNumber } = await req.json().catch(() => ({}));
  const { data: o } = await createClient().from('orders').select('id').eq('order_number', orderNumber).maybeSingle();
  if (!o) return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
  await markPaid(createAdminClient(), o.id, 'MOCK');
  return NextResponse.json({ ok: true });
}
