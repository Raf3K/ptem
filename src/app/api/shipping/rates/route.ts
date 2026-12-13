import { NextResponse } from 'next/server';
import { z } from 'zod';
import { quote } from '@/lib/shipping';
export async function POST(req: Request) {
  const p = z.object({ province: z.string().min(2).max(60), qty: z.number().int().min(1).max(100) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: 'Data tidak valid.' }, { status: 400 });
  return NextResponse.json({ options: quote(p.data.province, p.data.qty) });
}
