import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { CustomerToggle } from '@/components/admin-people';
import { rupiah } from '@/lib/utils';
import { STATUS_LABEL } from '@/lib/order-status';
export const dynamic = 'force-dynamic';
export default async function Customer({ params }: { params: { id: string } }) {
  const sb = createClient(); const { data: p } = await sb.from('profiles').select('*').eq('id', params.id).maybeSingle(); if (!p) notFound();
  const [{ data: addr }, { data: orders }] = await Promise.all([sb.from('addresses').select('*').eq('user_id', p.id), sb.from('orders').select('order_number,created_at,total,status').eq('user_id', p.id).order('created_at', { ascending: false })]);
  return (<div className="space-y-6 text-sm"><div className="flex items-center justify-between"><h1 className="font-serif text-3xl">{p.full_name ?? p.email}</h1><CustomerToggle id={p.id} active={p.is_active} /></div>
    <p className="text-neutral-500">{p.email} &middot; {p.phone ?? '-'} &middot; bergabung {new Date(p.created_at).toLocaleDateString('id-ID')} &middot; {p.is_active ? 'Aktif' : 'Nonaktif'}</p>
    <section><h2 className="mb-2 font-semibold">Alamat</h2>{addr?.length ? addr.map((a) => <p key={a.id} className="border-b py-1 dark:border-neutral-800">{a.label}: {a.recipient_name}, {a.full_address}, {a.city}, {a.province} {a.postal_code}{a.is_default && ' (utama)'}</p>) : <p className="text-neutral-500">Belum ada alamat tersimpan.</p>}</section>
    <section><h2 className="mb-2 font-semibold">Riwayat pembelian</h2>{orders?.map((o) => <Link key={o.order_number} href={`/admin/orders/${o.order_number}`} className="flex justify-between border-b py-1 hover:text-accent dark:border-neutral-800"><span>{o.order_number}</span><span>{STATUS_LABEL[o.status]}</span><span>{rupiah(o.total)}</span></Link>)}{!orders?.length && <p className="text-neutral-500">Belum ada pesanan.</p>}</section></div>);
}
