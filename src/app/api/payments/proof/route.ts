import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { rateLimit } from '@/lib/rate-limit';
const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' };
export async function POST(req: Request) {
  const sb = createClient(); const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
  if (!rateLimit(`proof:${user.id}`, 6)) return NextResponse.json({ error: 'Terlalu banyak unggahan.' }, { status: 429 });
  const form = await req.formData(); const file = form.get('file'); const orderNumber = String(form.get('orderNumber') ?? '');
  if (!(file instanceof File) || !TYPES[file.type]) return NextResponse.json({ error: 'Format file harus JPG, PNG, WEBP, atau PDF.' }, { status: 400 });
  if (file.size > 3 * 1024 * 1024) return NextResponse.json({ error: 'Ukuran file maksimal 3 MB.' }, { status: 400 });
  const { data: order } = await sb.from('orders').select('id,status,payments(method)').eq('order_number', orderNumber).maybeSingle(); // RLS: hanya milik user
  if (!order || order.status !== 'pending_payment' || (order.payments as any)?.[0]?.method !== 'bank_transfer')
    return NextResponse.json({ error: 'Pesanan tidak dapat menerima bukti transfer.' }, { status: 400 });
  const admin = createAdminClient(); const path = `${user.id}/${orderNumber}-${Date.now()}.${TYPES[file.type]}`;
  const up = await admin.storage.from('payment-proofs').upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type });
  if (up.error) return NextResponse.json({ error: 'Gagal mengunggah file.' }, { status: 500 });
  await admin.from('payments').update({ proof_url: path }).eq('order_id', order.id);
  return NextResponse.json({ ok: true });
}
