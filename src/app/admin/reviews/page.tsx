import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { ReviewActions } from '@/components/admin-people';
export const dynamic = 'force-dynamic';
export default async function AdminReviews({ searchParams }: { searchParams: { status?: string } }) {
  const sb = createClient(); const st = ['published', 'hidden', 'pending'].includes(searchParams.status ?? '') ? searchParams.status! : null;
  let query: any = sb.from('reviews').select('id,rating,comment,status,created_at,products(name),profiles(full_name,email)').order('created_at', { ascending: false }).limit(100); if (st) query = query.eq('status', st);
  const [{ data }, { data: prods }] = await Promise.all([query, sb.from('products').select('name,avg_rating,review_count').gt('review_count', 0).order('review_count', { ascending: false }).limit(10)]);
  return (<div className="space-y-8 text-sm"><div className="flex items-center gap-4"><h1 className="font-serif text-3xl">Review</h1>{[['', 'Semua'], ['published', 'Tayang'], ['hidden', 'Disembunyikan'], ['pending', 'Menunggu']].map(([k, l]) => <Link key={k} href={k ? `/admin/reviews?status=${k}` : '/admin/reviews'} className={(st ?? '') === k ? 'underline' : 'text-neutral-500'}>{l}</Link>)}</div>
    <ul className="divide-y dark:divide-neutral-800">{data?.map((r: any) => <li key={r.id} className="flex flex-wrap items-start justify-between gap-2 py-3"><div><p><b>{r.products?.name}</b> &middot; {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)} &middot; <span className="text-neutral-500">{r.profiles?.full_name ?? r.profiles?.email} &middot; {new Date(r.created_at).toLocaleDateString('id-ID')} &middot; {r.status}</span></p><p className="mt-1">{r.comment}</p></div><ReviewActions id={r.id} status={r.status} /></li>)}</ul>
    {!data?.length && <p className="text-neutral-500">Tidak ada ulasan.</p>}
    <section><h2 className="mb-2 font-semibold">Rating per produk</h2>{prods?.map((p) => <p key={p.name} className="flex justify-between border-b py-1 dark:border-neutral-800"><span>{p.name}</span><span>{Number(p.avg_rating).toFixed(1)} / 5 ({p.review_count})</span></p>)}</section></div>);
}
