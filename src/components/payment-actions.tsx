'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export function PaymentActions({ orderNumber, mode, payUrl, mockEnabled }: { orderNumber: string; mode: 'bank' | 'gateway'; payUrl?: string; mockEnabled: boolean }) {
  const router = useRouter(); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); const fd = new FormData(e.currentTarget); fd.set('orderNumber', orderNumber);
    const r = await fetch('/api/payments/proof', { method: 'POST', body: fd }); const d = await r.json(); setBusy(false);
    setMsg(r.ok ? 'Bukti transfer terkirim. Admin akan memverifikasi.' : d.error); if (r.ok) router.refresh();
  }
  async function mock() { await fetch('/api/payments/mock-pay', { method: 'POST', body: JSON.stringify({ orderNumber }) }); router.refresh(); }
  return (
    <div className="mt-6 space-y-3 text-sm">
      {mode === 'bank' && <form onSubmit={upload} className="space-y-2"><input type="file" name="file" required accept="image/jpeg,image/png,image/webp,application/pdf" /><button disabled={busy} className="block bg-accent px-5 py-2 font-semibold text-white disabled:opacity-50">{busy ? 'Mengunggah...' : 'Kirim Bukti Transfer'}</button></form>}
      {mode === 'gateway' && payUrl && <a href={payUrl} className="inline-block bg-accent px-5 py-2 font-semibold text-white">Bayar Sekarang</a>}
      {mockEnabled && <button onClick={mock} className="block border border-dashed px-5 py-2">[DEV] Simulasikan pembayaran berhasil</button>}
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}
