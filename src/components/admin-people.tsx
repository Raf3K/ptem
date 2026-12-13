'use client';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
export function ReviewActions({ id, status }: { id: string; status: string }) {
  const sb = createClient(); const r = useRouter(); const set = async (s: string) => { await sb.from('reviews').update({ status: s }).eq('id', id); r.refresh(); };
  return (<span className="flex gap-3 text-xs underline">{status !== 'published' && <button onClick={() => set('published')}>Tampilkan</button>}{status !== 'hidden' && <button onClick={() => set('hidden')}>Sembunyikan</button>}
    <button className="text-red-500" onClick={async () => { if (confirm('Hapus ulasan ini secara permanen?')) { await sb.from('reviews').delete().eq('id', id); r.refresh(); } }}>Hapus</button></span>);
}
export function CustomerToggle({ id, active }: { id: string; active: boolean }) {
  const sb = createClient(); const r = useRouter();
  return <button className={`text-xs underline ${active ? 'text-red-500' : ''}`} onClick={async () => { if (active && !confirm('Nonaktifkan akun pelanggan ini? Ia tidak akan bisa checkout.')) return; await sb.from('profiles').update({ is_active: !active }).eq('id', id); r.refresh(); }}>{active ? 'Nonaktifkan' : 'Aktifkan'}</button>;
}
