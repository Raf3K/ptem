import { createClient } from './supabase/server';
export const PAGE_SIZE = 12;
export type Q = Record<string, string | undefined>;
export type Preset = { isNew?: boolean; best?: boolean; sale?: boolean };
export const CARD_SELECT = 'id,name,slug,base_price,discount_price,avg_rating,is_new_arrival,is_best_seller,brands(name,slug),product_images(image_url,is_primary)';

export async function getProducts(q: Q, preset: Preset = {}) {
  const sb = createClient();
  let ids: string[] | null = null;
  if (q.size || q.color || q.stock === '1') {
    let vq: any = sb.from('product_variants').select('product_id, shoe_sizes!inner(eu), colors!inner(name)');
    if (q.size) vq = vq.eq('shoe_sizes.eu', Number(q.size));
    if (q.color) vq = vq.eq('colors.name', q.color);
    if (q.stock === '1') vq = vq.gt('stock', 0);
    const { data } = await vq;
    ids = Array.from(new Set<string>((data ?? []).map((v: any) => v.product_id)));
    if (!ids.length) return { items: [], total: 0, page: 1 };
  }
  const page = Math.max(1, Number(q.page) || 1);
  let query: any = sb.from('products')
    .select(`id,name,slug,base_price,discount_price,avg_rating,is_new_arrival,is_best_seller,brands${q.brand ? '!inner' : ''}(name,slug),categories${q.category ? '!inner' : ''}(slug),product_images(image_url,is_primary)`, { count: 'exact' })
    .eq('is_active', true);
  if (ids) query = query.in('id', ids);
  if (q.category) query = query.eq('categories.slug', q.category);
  if (q.brand) query = query.eq('brands.slug', q.brand);
  if (['men', 'women', 'unisex', 'kids'].includes(q.gender ?? '')) query = query.eq('gender', q.gender);
  if (Number(q.min) > 0) query = query.gte('base_price', Number(q.min));
  if (Number(q.max) > 0) query = query.lte('base_price', Number(q.max));
  if (Number(q.rating) > 0) query = query.gte('avg_rating', Number(q.rating));
  if (q.q) {
    const term = q.q.replace(/[%,()]/g, ' ').trim();
    if (term) { const { data: bs } = await sb.from('brands').select('id').ilike('name', `%${term}%`); const bid = (bs ?? []).map((b: any) => b.id);
      query = query.or(`name.ilike.%${term}%${bid.length ? `,brand_id.in.(${bid.join(',')})` : ''}`); }
  }
  if (preset.isNew) query = query.eq('is_new_arrival', true);
  if (preset.best) query = query.eq('is_best_seller', true);
  if (preset.sale) query = query.not('discount_price', 'is', null);
  const sorts: Record<string, [string, boolean]> = {
    newest: ['created_at', false], price_asc: ['base_price', true], price_desc: ['base_price', false],
    best: ['sold_count', false], rating: ['avg_rating', false],
  };
  const [col, asc] = sorts[q.sort ?? 'newest'] ?? sorts.newest;
  const from = (page - 1) * PAGE_SIZE;
  const { data, count } = await query.order(col, { ascending: asc }).range(from, from + PAGE_SIZE - 1);
  return { items: data ?? [], total: count ?? 0, page };
}
