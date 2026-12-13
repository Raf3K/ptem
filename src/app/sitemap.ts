import type { MetadataRoute } from 'next';
import { createClient } from '@/lib/supabase/server';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const { data } = await createClient().from('products').select('slug,updated_at').eq('is_active', true);
  return [...['', '/shop', '/new-arrivals', '/best-sellers', '/sale'].map((p) => ({ url: site + p })),
    ...(data ?? []).map((p) => ({ url: `${site}/products/${p.slug}`, lastModified: p.updated_at }))];
}
