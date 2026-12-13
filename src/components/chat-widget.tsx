'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
export function ChatWidget() {
  const sb = useMemo(() => createClient(), []); const path = usePathname();
  const [open, setOpen] = useState(false); const [user, setUser] = useState<any>(null); const [conv, setConv] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<any[]>([]); const [text, setText] = useState(''); const [err, setErr] = useState(''); const end = useRef<HTMLDivElement>(null);
  const add = (m: any) => setMsgs((a) => (a.some((x) => x.id === m.id) ? a : [...a, m]));
  useEffect(() => { if (!open) return; (async () => {
    const { data: { user } } = await sb.auth.getUser(); setUser(user); if (!user) return;
    const { data: c } = await sb.from('chat_conversations').select('id').eq('user_id', user.id).eq('status', 'open').order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (c) { setConv(c.id); const { data: m } = await sb.from('chat_messages').select('*').eq('conversation_id', c.id).order('created_at'); setMsgs(m ?? []); }
  })(); }, [open, sb]);
  useEffect(() => { if (!conv) return; const ch = sb.channel('chat-' + conv).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `conversation_id=eq.${conv}` }, (p) => add(p.new)).subscribe(); return () => { sb.removeChannel(ch); }; }, [conv, sb]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, open]);
  async function send(e: React.FormEvent) {
    e.preventDefault(); const body = text.trim(); if (!body || !user) return; setErr(''); setText('');
    let id = conv;
    if (!id) { const { data, error } = await sb.from('chat_conversations').insert({ user_id: user.id }).select('id').single(); if (error || !data) return setErr('Gagal memulai chat.'); id = data.id; setConv(id); }
    const { data, error } = await sb.from('chat_messages').insert({ conversation_id: id, sender_id: user.id, message: body.slice(0, 2000) }).select().single();
    if (error) setErr('Pesan gagal terkirim.'); else add(data);
  }
  if (path.startsWith('/admin') || path.startsWith('/invoice')) return null;
  return (<div className="fixed bottom-20 right-5 z-50 print:hidden">
    {open && <div className="mb-3 flex h-96 w-80 flex-col overflow-hidden rounded-lg border bg-white text-sm shadow-xl dark:border-neutral-700 dark:bg-neutral-900" role="dialog" aria-label="Live chat">
      <div className="bg-accent px-4 py-2 font-semibold text-white">Chat dengan kami</div>
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {!user ? <p className="text-neutral-500">Silakan <Link href="/login" className="underline">masuk</Link> untuk memulai chat.</p> : !msgs.length && <p className="text-neutral-500">Halo! Ada yang bisa kami bantu?</p>}
        {msgs.map((m) => <div key={m.id} className={m.is_from_admin ? '' : 'text-right'}><span className={`inline-block max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-1.5 text-left ${m.is_from_admin ? 'bg-neutral-200 text-black' : 'bg-accent text-white'}`}>{m.message}</span></div>)}<div ref={end} /></div>
      {user && <form onSubmit={send} className="flex gap-2 border-t p-2 dark:border-neutral-700"><input value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} placeholder="Tulis pesan..." className="flex-1 rounded border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-700" /><button className="bg-accent px-3 text-white">Kirim</button></form>}
      {err && <p role="alert" className="px-3 pb-2 text-red-500">{err}</p>}</div>}
    <button onClick={() => setOpen(!open)} className="rounded-full bg-black px-4 py-3 text-sm font-semibold text-white shadow-lg dark:bg-white dark:text-black">{open ? 'Tutup' : 'Chat'}</button></div>);
}
