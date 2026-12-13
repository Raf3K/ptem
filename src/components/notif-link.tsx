'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
export function NotifLink() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const sb = createClient(); let ch: any; let off = false;
    const count = async () => { const { count } = await sb.from('notifications').select('id', { count: 'exact', head: true }).eq('is_read', false); if (!off) setN(count ?? 0); };
    sb.auth.getUser().then(({ data: { user } }) => { if (!user || off) return; count(); ch = sb.channel('notif-' + user.id).on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, count).subscribe(); });
    return () => { off = true; if (ch) sb.removeChannel(ch); };
  }, []);
  return <Link href="/account/notifications" aria-label="Notifikasi" className="relative"><Bell className="h-5 w-5" />{n > 0 && <span className="absolute -right-2 -top-2 rounded-full bg-accent px-1.5 text-[10px] text-white">{n > 9 ? '9+' : n}</span>}</Link>;
}
