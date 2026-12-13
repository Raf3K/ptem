import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { rateLimit } from '@/lib/rate-limit';
export async function POST(req: Request) {
  if (!rateLimit(`ct:${req.headers.get('x-forwarded-for') ?? 'local'}`, 3, 600_000)) return NextResponse.json({ error: 'Terlalu banyak pesan. Coba lagi nanti.' }, { status: 429 });
  const p = z.object({ name: z.string().trim().min(2).max(80), email: z.string().email().max(120), subject: z.string().max(120).optional(), message: z.string().trim().min(10).max(2000) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: 'Periksa kembali isian formulir.' }, { status: 400 });
  const { error } = await createAdminClient().from('contact_messages').insert(p.data);
  return error ? NextResponse.json({ error: 'Gagal mengirim pesan.' }, { status: 500 }) : NextResponse.json({ ok: true });
}
