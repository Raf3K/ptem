'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
export function AdminChatThread({ conversationId, initial, adminId, status }: { conversationId: string; initial: any[]; adminId: string; status: string }) {
  const sb = useMemo(() => createClient(), []); const r = useRouter(); const [msgs, setMsgs] = useState(initial); const [text, setText] = useState(''); const end = useRef<HTMLDivElement>(null);
  const add = (m: any) => setMsgs((a) => (a.some((x) => x.id === m.id) ? a : [...a, m]));
  useEffect(() => { setMsgs(initial); }, [conversationId, initial]);
  useEffect(() => { const ch = sb.channel('admin-chat-' + conversationId).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `conversation_id=eq.${conversationId}` }, (p) => add(p.new)).subscribe(); return () => { sb.removeChannel(ch); }; }, [conversationId, sb]);
  useEffect(() => { end.current?.scrollIntoView(); }, [msgs]);
  async function send(e: React.FormEvent) { e.preventDefault(); const body = text.trim(); if (!body) return; setText('');
    const { data } = await sb.from('chat_messages').insert({ conversation_id: conversationId, sender_id: adminId, is_from_admin: true, message: body.slice(0, 2000) }).select().single(); if (data) add(data); }
  return (<div className="flex h-[28rem] flex-col rounded border text-sm dark:border-neutral-800"><div className="flex-1 space-y-2 overflow-y-auto p-3">
    {msgs.map((m) => <div key={m.id} className={m.is_from_admin ? 'text-right' : ''}><span className={`inline-block max-w-[80%] whitespace-pre-wrap rounded-lg px-3 py-1.5 text-left ${m.is_from_admin ? 'bg-accent text-white' : 'bg-neutral-200 text-black'}`}>{m.message}</span></div>)}<div ref={end} /></div>
    <form onSubmit={send} className="flex gap-2 border-t p-2 dark:border-neutral-800"><input value={text} onChange={(e) => setText(e.target.value)} placeholder="Balas..." className="flex-1 rounded border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-700" /><button className="bg-accent px-4 text-white">Kirim</button>
      <button type="button" className="border px-3" onClick={async () => { await sb.from('chat_conversations').update({ status: status === 'open' ? 'closed' : 'open' }).eq('id', conversationId); r.refresh(); }}>{status === 'open' ? 'Tutup' : 'Buka lagi'}</button></form></div>);
}
