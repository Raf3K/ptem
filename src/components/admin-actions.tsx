'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { STATUS_LABEL } from '@/lib/order-status';
const f = 'rounded border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-neutral-700';
export function AdminOrderActions(p: { orderId: string; status: string; paymentMethod?: string; hasProof: boolean; courier: string; tracking: string }) {
  const r = useRouter(); const [status, setStatus] = useState(['paid', 'processing', 'packed', 'shipped', 'in_transit', 'delivered'].includes(p.status) ? p.status : 'processing');
  const [courier, setCourier] = useState(p.courier); const [tracking, setTracking] = useState(p.tracking); const [msg, setMsg] = useState('');
  const post = async (url: string, body: object) => { const res = await fetch(url, { method: 'POST', body: JSON.stringify(body) }); const d = await res.json(); setMsg(res.ok ? 'Tersimpan.' : d.error); if (res.ok) r.refresh(); };
  const open = !['cancelled', 'delivered'].includes(p.status);
  return (<div className="space-y-4 rounded border p-4 dark:border-neutral-800">
    {p.status === 'pending_payment' && p.paymentMethod === 'bank_transfer' && <div className="flex gap-2"><span>Verifikasi bukti:</span>
      <button disabled={!p.hasProof} className="bg-green-700 px-3 py-1 text-white disabled:opacity-40" onClick={() => confirm('Setujui pembayaran ini?') && post('/api/admin/payments/verify', { orderId: p.orderId, approve: true })}>Setujui</button>
      <button disabled={!p.hasProof} className="border border-red-500 px-3 py-1 text-red-500 disabled:opacity-40" onClick={() => post('/api/admin/payments/verify', { orderId: p.orderId, approve: false })}>Tolak</button></div>}
    {p.status !== 'pending_payment' && open && <div className="flex flex-wrap items-center gap-2">
      <select className={f} value={status} onChange={(e) => setStatus(e.target.value)}>{['processing', 'packed', 'shipped', 'in_transit', 'delivered'].map((s) => <option key={s} value={s} className="text-black">{STATUS_LABEL[s]}</option>)}</select>
      <input className={f} placeholder="Ekspedisi" value={courier} onChange={(e) => setCourier(e.target.value)} /><input className={f} placeholder="No. resi" value={tracking} onChange={(e) => setTracking(e.target.value)} />
      <button className="bg-accent px-3 py-1 text-white" onClick={() => post('/api/admin/orders/status', { orderId: p.orderId, status, courier, tracking })}>Simpan</button></div>}
    {open && <button className="border border-red-500 px-3 py-1 text-red-500" onClick={async () => { if (!confirm('Batalkan pesanan dan kembalikan stok?')) return; const { error } = await createClient().rpc('cancel_order', { p_order_id: p.orderId, p_reason: 'Dibatalkan oleh admin' }); setMsg(error ? error.message : 'Pesanan dibatalkan.'); r.refresh(); }}>Batalkan pesanan</button>}
    {msg && <p role="status">{msg}</p>}</div>);
}
export function StockEditor({ id, stock }: { id: string; stock: number }) {
  const r = useRouter(); const [v, setV] = useState(stock); const [ok, setOk] = useState('');
  return (<span className="flex items-center gap-2"><input type="number" min={0} className={f + ' w-20'} value={v} onChange={(e) => setV(Math.max(0, Number(e.target.value)))} />
    <button className="border px-2 py-1 text-xs" onClick={async () => { const { error } = await createClient().from('product_variants').update({ stock: v }).eq('id', id); setOk(error ? 'Gagal' : 'OK'); r.refresh(); }}>Simpan</button><span className="text-xs">{ok}</span></span>);
}
export function ToggleActive({ id, active }: { id: string; active: boolean }) {
  const r = useRouter();
  return <button className="text-xs underline" onClick={async () => { await createClient().from('products').update({ is_active: !active }).eq('id', id); r.refresh(); }}>{active ? 'Nonaktifkan' : 'Aktifkan'}</button>;
}
export function DeleteProduct({ id }: { id: string }) {
  const r = useRouter();
  return <button className="text-xs text-red-500 underline" onClick={async () => { if (!confirm('Hapus produk ini beserta varian dan gambarnya? Riwayat pesanan tetap tersimpan.')) return; await createClient().from('products').delete().eq('id', id); r.refresh(); }}>Hapus</button>;
}
