import { createClient } from '@/lib/supabase/server';
import { FlashSaleManager } from '@/components/admin-content';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const sb = createClient();
  const [s, p] = await Promise.all([sb.from('flash_sales').select('*,flash_sale_items(id,sale_price,stock_limit,sold,products(name))').order('start_at', { ascending: false }), sb.from('products').select('id,name,base_price').eq('is_active', true).order('name')]);
  return <><h1 className="mb-4 font-serif text-3xl">Flash Sale</h1><FlashSaleManager sales={s.data ?? []} products={p.data ?? []} /></>;
}
