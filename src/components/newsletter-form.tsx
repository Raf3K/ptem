'use client';
import { useState } from 'react';
export function NewsletterForm() {
  const [email, setEmail] = useState(''); const [msg, setMsg] = useState('');
  async function go(e: React.FormEvent) { e.preventDefault(); const r = await fetch('/api/newsletter', { method: 'POST', body: JSON.stringify({ email }) }); const d = await r.json(); setMsg(r.ok ? 'Terima kasih sudah berlangganan!' : d.error); if (r.ok) setEmail(''); }
  return <form onSubmit={go} className="mx-auto flex max-w-md gap-2"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email kamu" className="flex-1 rounded border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700" /><button className="bg-accent px-4 text-sm font-semibold text-white">Berlangganan</button>{msg && <p className="sr-only" role="status">{msg}</p>}</form>;
}
