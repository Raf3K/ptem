import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { rateLimit } from '@/lib/rate-limit';
export async function POST(req: Request) {
  if (!rateLimit(`nl:${req.headers.get('x-forwarded-for') ?? 'local'}`, 5)) return NextResponse.json({ error: 'Terlalu banyak percobaan.' }, { status: 429 });
  const p = z.object({ email: z.string().email().max(120) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: 'Email tidak valid.' }, { status: 400 });
  await createAdminClient().from('newsletter_subscribers').upsert({ email: p.data.email.toLowerCase() }, { onConflict: 'email', ignoreDuplicates: true });
  return NextResponse.json({ ok: true });
}
