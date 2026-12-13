'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/lib/cart-store';
import { createClient } from '@/lib/supabase/client';
import { rupiah } from '@/lib/utils';

const FIELDS: [string, string][] = [['recipient_name', 'Nama penerima'], ['phone', 'No. telepon'], ['province', 'Provinsi'], ['city', 'Kota/Kabupaten'], ['district', 'Kecamatan'], ['subdistrict', 'Kelurahan'], ['postal_code', 'Kode pos']];
const METHODS: [string, string][] = [['bank_transfer', 'Transfer Bank (upload bukti)'], ['virtual_account', 'Virtual Account'], ['qris', 'QRIS'], ['ewallet', 'E-wallet'], ['card', 'Kartu Kredit/Debit'], ['cod', 'COD (bayar di tempat)']];
const empty = { recipient_name: '', phone: '', province: '', city: '', district: '', subdistrict: '', postal_code: '', full_address: '' };

export default function CheckoutPage() {
  const sb = createClient(); const router = useRouter(); const { lines, clear } = useCart();
  const [m, setM] = useState(false); const [addr, setAddr] = useState<Record<string, string>>(empty);
  const [saved, setSaved] = useState<any[]>([]); const [rates, setRates] = useState<any[]>([]); const [shipId, setShipId] = useState('');
  const [method, setMethod] = useState('bank_transfer'); const [code, setCode] = useState(''); const [discount, setDiscount] = useState(0); const [vmsg, setVmsg] = useState('');
  const [notes, setNotes] = useState(''); const [saveAddr, setSaveAddr] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const qty = lines.reduce((a, l) => a + l.qty, 0); const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const ship = rates.find((r) => r.id === shipId)?.cost ?? 0;

  useEffect(() => { setM(true); sb.from('addresses').select('*').order('is_default', { ascending: false }).then(({ data }) => setSaved(data ?? [])); }, []);
  useEffect(() => {
    setShipId(''); if (addr.province.trim().length < 3 || !qty) return setRates([]);
    const t = setTimeout(async () => {
      const r = await fetch('/api/shipping/rates', { method: 'POST', body: JSON.stringify({ province: addr.province, qty }) });
      if (r.ok) setRates((await r.json()).options);
    }, 400); return () => clearTimeout(t);
  }, [addr.province, qty]);

  async function applyVoucher() {
    setVmsg(''); const r = await fetch('/api/voucher', { method: 'POST', body: JSON.stringify({ code, subtotal }) }); const d = await r.json();
    if (!r.ok) { setDiscount(0); return setVmsg(d.error); } setDiscount(d.discount); setVmsg(`Voucher dipakai: hemat ${rupiah(d.discount)}`);
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); if (!shipId) return setErr('Pilih layanan pengiriman.'); setBusy(true);
    const r = await fetch('/api/checkout', { method: 'POST', body: JSON.stringify({
      items: lines.map((l) => ({ variantId: l.variantId, qty: l.qty })), address: addr, shippingId: shipId, paymentMethod: method, voucherCode: discount ? code : null, notes }) });
    const d = await r.json(); setBusy(false);
    if (!r.ok) return setErr(d.error ?? 'Terjadi kesalahan. Coba lagi.');
    if (saveAddr) { const { data: { user } } = await sb.auth.getUser(); if (user) await sb.from('addresses').insert({ ...addr, user_id: user.id }); }
    clear(); if (d.redirectUrl) location.href = d.redirectUrl; else router.push(`/payment/${d.orderNumber}`);
  }
  if (!m) return <div className="mx-auto h-64 max-w-5xl animate-pulse px-4 py-10" />;
  if (!lines.length) return <p className="py-24 text-center text-neutral-500">Keranjang kosong.</p>;
  const f = 'w-full rounded border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700';
  return (
    <form onSubmit={submit} className="mx-auto grid max-w-5xl gap-10 px-4 py-10 md:grid-cols-[1fr_340px]">
      <div className="space-y-8">
        <section><h2 className="mb-3 font-serif text-2xl">Alamat Pengiriman</h2>
          {!!saved.length && <select className={f + ' mb-3'} defaultValue="" onChange={(e) => { const a = saved.find((s) => s.id === e.target.value); if (a) setAddr(Object.fromEntries(Object.keys(empty).map((k) => [k, a[k] ?? '']))); }}>
            <option value="">Pilih alamat tersimpan...</option>{saved.map((s) => <option key={s.id} value={s.id} className="text-black">{s.label} - {s.recipient_name}, {s.city}</option>)}</select>}
          <div className="grid gap-3 md:grid-cols-2">{FIELDS.map(([k, l]) => <input key={k} required placeholder={l} className={f} value={addr[k]} onChange={(e) => setAddr({ ...addr, [k]: e.target.value })} />)}
            <textarea required placeholder="Alamat lengkap (jalan, nomor, RT/RW)" className={f + ' md:col-span-2'} value={addr.full_address} onChange={(e) => setAddr({ ...addr, full_address: e.target.value })} /></div>
          <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} /> Simpan alamat ini</label></section>
        <section><h2 className="mb-3 font-serif text-2xl">Pengiriman</h2>
          {!rates.length ? <p className="text-sm text-neutral-500">Isi provinsi untuk melihat opsi pengiriman.</p> : <div className="space-y-2">{rates.map((r) => (
            <label key={r.id} className="flex cursor-pointer justify-between rounded border p-3 text-sm dark:border-neutral-700"><span><input type="radio" name="ship" className="mr-2" checked={shipId === r.id} onChange={() => setShipId(r.id)} />{r.courier} {r.service} <span className="text-neutral-500">({r.etd})</span></span><span>{rupiah(r.cost)}</span></label>))}</div>}</section>
        <section><h2 className="mb-3 font-serif text-2xl">Pembayaran</h2>
          <div className="grid gap-2 md:grid-cols-2">{METHODS.map(([v, l]) => <label key={v} className="flex cursor-pointer items-center gap-2 rounded border p-3 text-sm dark:border-neutral-700"><input type="radio" name="pay" checked={method === v} onChange={() => setMethod(v)} />{l}</label>)}</div></section>
        <textarea placeholder="Catatan untuk penjual (opsional)" className={f} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <aside className="h-fit space-y-3 rounded-lg border p-5 text-sm dark:border-neutral-800">
        <h2 className="font-serif text-xl">Ringkasan</h2>
        {lines.map((l) => <div key={l.variantId} className="flex justify-between gap-2"><span>{l.name} ({l.size}) x{l.qty}</span><span>{rupiah(l.price * l.qty)}</span></div>)}
        <div className="flex gap-2 border-t pt-3 dark:border-neutral-800"><input className={f} placeholder="Kode voucher" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} /><button type="button" onClick={applyVoucher} className="border px-3">Pakai</button></div>
        {vmsg && <p className="text-xs">{vmsg}</p>}
        <div className="flex justify-between"><span>Subtotal</span><span>{rupiah(subtotal)}</span></div>
        <div className="flex justify-between"><span>Diskon</span><span>-{rupiah(discount)}</span></div>
        <div className="flex justify-between"><span>Ongkir</span><span>{shipId ? rupiah(ship) : '-'}</span></div>
        <div className="flex justify-between border-t pt-3 text-base font-semibold dark:border-neutral-800"><span>Total</span><span>{rupiah(subtotal - discount + ship)}</span></div>
        <p className="text-xs text-neutral-500">Total final dihitung ulang oleh server.</p>
        {err && <p role="alert" className="text-red-500">{err}</p>}
        <button disabled={busy} className="w-full bg-accent py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Memproses...' : 'Buat Pesanan'}</button>
      </aside>
    </form>
  );
}
