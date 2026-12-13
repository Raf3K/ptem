'use client';
import { useState } from 'react';
export default function ContactPage() {
  const [f, setF] = useState({ name: '', email: '', subject: '', message: '' }); const [msg, setMsg] = useState('');
  async function go(e: React.FormEvent) { e.preventDefault(); const r = await fetch('/api/contact', { method: 'POST', body: JSON.stringify(f) }); const d = await r.json(); setMsg(r.ok ? 'Pesan terkirim. Kami akan membalas lewat email.' : d.error); if (r.ok) setF({ name: '', email: '', subject: '', message: '' }); }
  const i = 'w-full rounded border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700';
  return (<div className="mx-auto max-w-xl px-4 py-12"><h1 className="font-serif text-4xl">Hubungi Kami</h1>
    <form onSubmit={go} className="mt-6 space-y-3"><input required className={i} placeholder="Nama" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <input required type="email" className={i} placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <input className={i} placeholder="Subjek" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
      <textarea required minLength={10} rows={5} className={i} placeholder="Pesan" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
      <button className="bg-accent px-6 py-2 font-semibold text-white">Kirim</button>{msg && <p role="status" className="text-sm">{msg}</p>}</form></div>);
}
