'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
export default function LoginPage() {
  const sb = createClient(); const router = useRouter(); const next = useSearchParams().get('next') ?? '/';
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'register'>('login'); const [msg, setMsg] = useState('');
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg('');
    const { error } = mode === 'login'
      ? await sb.auth.signInWithPassword({ email, password })
      : await sb.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}/auth/callback` } });
    if (error) return setMsg('Gagal: periksa email dan kata sandi kamu.');
    if (mode === 'register') return setMsg('Pendaftaran berhasil. Cek email untuk verifikasi.');
    router.push(next); router.refresh();
  }
  const input = 'w-full rounded border border-neutral-300 bg-transparent px-3 py-2 dark:border-neutral-700';
  return (
    <div className="mx-auto mt-20 max-w-sm px-4">
      <h1 className="mb-6 font-serif text-3xl">{mode === 'login' ? 'Masuk' : 'Daftar'}</h1>
      <form onSubmit={submit} className="space-y-3">
        <input className={input} type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={input} type="password" placeholder="Kata sandi (min. 8 karakter)" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="w-full bg-accent py-2 font-semibold text-white">{mode === 'login' ? 'Masuk' : 'Daftar'}</button>
      </form>
      <button className="mt-3 w-full border border-neutral-300 py-2 dark:border-neutral-700" onClick={() => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}/auth/callback?next=${next}` } })}>Lanjut dengan Google</button>
      {msg && <p className="mt-3 text-sm">{msg}</p>}
      <button className="mt-4 text-sm underline" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}</button>
    </div>
  );
}
