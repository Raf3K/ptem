import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { MarkAllRead } from '@/components/account-actions';
export const dynamic = 'force-dynamic';
export default async function NotificationsPage() {
  const { data } = await createClient().from('notifications').select('*').order('created_at', { ascending: false }).limit(50);
  return (<><div className="mb-6 flex items-center justify-between"><h1 className="font-serif text-3xl">Notifikasi</h1><MarkAllRead /></div>
    {!data?.length ? <p className="text-neutral-500">Belum ada notifikasi.</p> : <ul className="divide-y dark:divide-neutral-800">{data.map((n) => <li key={n.id} className="py-3 text-sm"><Link href={n.link ?? '#'} className={n.is_read ? 'text-neutral-500' : 'font-semibold'}>{n.title}<br /><span className="font-normal">{n.message}</span></Link></li>)}</ul>}</>);
}
