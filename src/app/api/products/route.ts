import { NextResponse } from 'next/server';
import { getProducts } from '@/lib/catalog';
import { rateLimit } from '@/lib/rate-limit';
export async function GET(req: Request) {
  if (!rateLimit(`prod:${req.headers.get('x-forwarded-for') ?? 'local'}`, 60)) return NextResponse.json({ error: 'Terlalu banyak permintaan.' }, { status: 429 });
  const q = Object.fromEntries(new URL(req.url).searchParams.entries());
  const { items, total, page } = await getProducts(q, { isNew: q.preset === 'new', best: q.preset === 'best', sale: q.preset === 'sale' });
  return NextResponse.json({ items, total, page });
}
