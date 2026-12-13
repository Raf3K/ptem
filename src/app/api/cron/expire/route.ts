import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data } = await createAdminClient().rpc('expire_unpaid_orders');
  return NextResponse.json({ cancelled: data });
}
