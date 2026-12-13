import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { AdminChatThread } from '@/components/admin-chat';
export const dynamic = 'force-dynamic';
export default async function AdminChat({ searchParams }: { searchParams: { c?: string } }) {
  const sb = createClient(); const { data: { user } } = await sb.auth.getUser();
  const { data: convs } = await sb.from('chat_conversations').select('id,status,last_message_at,profiles(full_name,email)').order('last_message_at', { ascending: false }).limit(50);
  const sel = convs?.find((c) => c.id === searchParams.c); const { data: msgs } = sel ? await sb.from('chat_messages').select('*').eq('conversation_id', sel.id).order('created_at') : { data: [] };
  return (<div className="space-y-4 text-sm"><div className="flex items-center gap-4"><h1 className="font-serif text-3xl">Live Chat</h1><Link href="/admin/chat" className="underline">Muat ulang daftar</Link></div>
    <div className="grid gap-4 md:grid-cols-[240px_1fr]"><ul className="max-h-[28rem] divide-y overflow-y-auto rounded border dark:divide-neutral-800 dark:border-neutral-800">{convs?.map((c: any) => <li key={c.id}><Link href={`/admin/chat?c=${c.id}`} className={`block p-3 hover:text-accent ${c.id === sel?.id ? 'bg-neutral-100 dark:bg-neutral-900' : ''}`}><b>{c.profiles?.full_name ?? c.profiles?.email}</b><br /><span className="text-xs text-neutral-500">{c.status} &middot; {new Date(c.last_message_at).toLocaleString('id-ID')}</span></Link></li>)}{!convs?.length && <li className="p-3 text-neutral-500">Belum ada percakapan.</li>}</ul>
      {sel ? <AdminChatThread conversationId={sel.id} initial={msgs ?? []} adminId={user!.id} status={sel.status} /> : <p className="text-neutral-500">Pilih percakapan di sebelah kiri.</p>}</div></div>);
}
