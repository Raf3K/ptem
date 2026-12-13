import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { rateLimit } from '@/lib/rate-limit';
// Hanya ESTIMASI untuk tampilan. Validasi final dilakukan di database (create_order).
export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for') ?? 'local';
  if (!rateLimit(`voucher:${ip}`, 15)) return NextResponse.json({ error: 'Terlalu banyak percobaan. Coba lagi sebentar.' }, { status: 429 });
  const p = z.object({ code: z.string().min(2).max(30), subtotal: z.number().int().min(0) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: 'Kode voucher tidak valid.' }, { status: 400 });
  const { data: v } = await createClient().from('vouchers').select('*').ilike('code', p.data.code.trim()).maybeSingle();
  const now = Date.now();
  if (!v || !v.is_active || (v.start_at && now < +new Date(v.start_at)) || (v.end_at && now > +new Date(v.end_at)) || (v.usage_limit && v.used_count >= v.usage_limit))
    return NextResponse.json({ error: 'Kode voucher tidak valid atau sudah habis.' }, { status: 400 });
  if (p.data.subtotal < v.min_purchase) return NextResponse.json({ error: `Minimal belanja Rp${v.min_purchase.toLocaleString('id-ID')}.` }, { status: 400 });
  let d = v.type === 'percent' ? Math.floor((p.data.subtotal * v.value) / 100) : v.value;
  if (v.type === 'percent' && v.max_discount) d = Math.min(d, v.max_discount);
  return NextResponse.json({ discount: Math.min(d, p.data.subtotal) });
}
