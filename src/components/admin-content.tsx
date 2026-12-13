'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';
import { uploadImage } from '@/lib/upload';
import { rupiah } from '@/lib/utils';
const i = 'rounded border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700';
const iso = (v: string) => new Date(v).toISOString();
const local = (v?: string | null) => (v ? new Date(+new Date(v) - new Date(v).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

export function FlashSaleManager({ sales, products }: { sales: any[]; products: any[] }) {
  const sb = createClient(); const r = useRouter(); const [msg, setMsg] = useState(''); const [f, setF] = useState({ name: '', start_at: '', end_at: '' });
  const [it, setIt] = useState<Record<string, { product_id: string; sale_price: string; stock_limit: string }>>({});
  async function create(e: React.FormEvent) {
    e.preventDefault(); setMsg(''); if (+new Date(f.end_at) <= +new Date(f.start_at)) return setMsg('Waktu berakhir harus setelah waktu mulai.');
    const { error } = await sb.from('flash_sales').insert({ name: f.name.trim(), start_at: iso(f.start_at), end_at: iso(f.end_at) }); if (error) return setMsg('Gagal membuat flash sale.'); setF({ name: '', start_at: '', end_at: '' }); r.refresh();
  }
  const upd = (id: string, k: string, v: string) => setIt({ ...it, [id]: { ...(it[id] ?? { product_id: '', sale_price: '', stock_limit: '' }), [k]: v } });
  async function addItem(saleId: string) {
    const v = it[saleId]; const prod = products.find((p) => p.id === v?.product_id); if (!v || !prod) return setMsg('Pilih produk.');
    const price = Number(v.sale_price), limit = Number(v.stock_limit);
    if (!(price >= 0) || price >= prod.base_price) return setMsg(`Harga flash harus lebih rendah dari harga normal (${rupiah(prod.base_price)}).`); if (!(limit > 0)) return setMsg('Kuota harus lebih dari 0.');
    const { error } = await sb.from('flash_sale_items').insert({ flash_sale_id: saleId, product_id: prod.id, sale_price: price, stock_limit: limit });
    setMsg(error ? (error.code === '23505' ? 'Produk sudah ada di flash sale ini.' : 'Gagal menambah produk.') : ''); r.refresh();
  }
  return (<div className="space-y-8 text-sm"><form onSubmit={create} className="flex flex-wrap items-end gap-2"><input required className={i} placeholder="Nama flash sale" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
    <label>Mulai<input required type="datetime-local" className={i + ' ml-1'} value={f.start_at} onChange={(e) => setF({ ...f, start_at: e.target.value })} /></label>
    <label>Selesai<input required type="datetime-local" className={i + ' ml-1'} value={f.end_at} onChange={(e) => setF({ ...f, end_at: e.target.value })} /></label><button className="bg-accent px-4 py-2 font-semibold text-white">Buat</button></form>
    {msg && <p role="alert" className="text-red-500">{msg}</p>}
    {sales.map((s) => (<section key={s.id} className="rounded border p-4 dark:border-neutral-800"><div className="flex flex-wrap items-center justify-between gap-2"><p><b>{s.name}</b> <span className="text-neutral-500">{new Date(s.start_at).toLocaleString('id-ID')} - {new Date(s.end_at).toLocaleString('id-ID')}</span></p>
      <span className="flex gap-3"><button className="underline" onClick={async () => { await sb.from('flash_sales').update({ is_active: !s.is_active }).eq('id', s.id); r.refresh(); }}>{s.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button>
        <button className="text-red-500 underline" onClick={async () => { if (confirm('Hapus flash sale ini?')) { await sb.from('flash_sales').delete().eq('id', s.id); r.refresh(); } }}>Hapus</button></span></div>
      <ul className="mt-3 divide-y dark:divide-neutral-800">{s.flash_sale_items.map((x: any) => <li key={x.id} className="flex justify-between py-1"><span>{x.products?.name} - {rupiah(x.sale_price)} (terjual {x.sold}/{x.stock_limit})</span>
        <button className="text-red-500 underline" onClick={async () => { await sb.from('flash_sale_items').delete().eq('id', x.id); r.refresh(); }}>Hapus</button></li>)}</ul>
      <div className="mt-3 flex flex-wrap gap-2"><select className={i} value={it[s.id]?.product_id ?? ''} onChange={(e) => upd(s.id, 'product_id', e.target.value)}><option value="">Produk...</option>{products.map((p) => <option key={p.id} value={p.id} className="text-black">{p.name}</option>)}</select>
        <input type="number" min={0} className={i + ' w-36'} placeholder="Harga flash" value={it[s.id]?.sale_price ?? ''} onChange={(e) => upd(s.id, 'sale_price', e.target.value)} />
        <input type="number" min={1} className={i + ' w-28'} placeholder="Kuota" value={it[s.id]?.stock_limit ?? ''} onChange={(e) => upd(s.id, 'stock_limit', e.target.value)} /><button className="border px-3" onClick={() => addItem(s.id)}>Tambah produk</button></div></section>))}</div>);
}

export function BannerManager({ banners }: { banners: any[] }) {
  const sb = createClient(); const r = useRouter(); const [msg, setMsg] = useState(''); const [file, setFile] = useState<File | null>(null);
  const [f, setF] = useState({ title: '', subtitle: '', link_url: '/shop', start_at: '', end_at: '' });
  async function add(e: React.FormEvent) {
    e.preventDefault(); setMsg(''); if (!file) return setMsg('Pilih gambar banner.');
    try { const { url } = await uploadImage(sb, 'product-images', 'banners', file);
      const { error } = await sb.from('banners').insert({ title: f.title.trim(), subtitle: f.subtitle || null, link_url: f.link_url || null, image_url: url, sort_order: banners.length + 1, start_at: f.start_at ? iso(f.start_at) : null, end_at: f.end_at ? iso(f.end_at) : null });
      if (error) throw new Error('Gagal menyimpan banner.'); setF({ title: '', subtitle: '', link_url: '/shop', start_at: '', end_at: '' }); setFile(null); r.refresh();
    } catch (err: any) { setMsg(err.message); }
  }
  return (<div className="space-y-6 text-sm"><form onSubmit={add} className="grid gap-2 md:grid-cols-2"><input required className={i} placeholder="Judul" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /><input className={i} placeholder="Subjudul" value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} />
    <input className={i} placeholder="Link (mis. /sale)" value={f.link_url} onChange={(e) => setF({ ...f, link_url: e.target.value })} /><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
    <label>Tayang mulai<input type="datetime-local" className={i + ' ml-1'} value={f.start_at} onChange={(e) => setF({ ...f, start_at: e.target.value })} /></label><label>Berakhir<input type="datetime-local" className={i + ' ml-1'} value={f.end_at} onChange={(e) => setF({ ...f, end_at: e.target.value })} /></label>
    <button className="bg-accent px-4 py-2 font-semibold text-white md:col-span-2">Tambah Banner</button>{msg && <p role="alert" className="text-red-500 md:col-span-2">{msg}</p>}</form>
    <ul className="divide-y dark:divide-neutral-800">{banners.map((b) => <li key={b.id} className="flex items-center justify-between gap-3 py-2"><span className="flex items-center gap-3"><span className="relative h-12 w-24 overflow-hidden rounded bg-neutral-100 dark:bg-neutral-900"><Image src={b.image_url} alt="" fill unoptimized className="object-cover" /></span><span><b>{b.title}</b><br /><span className="text-neutral-500">{b.link_url}</span></span></span>
      <span className="flex gap-3"><button className="underline" onClick={async () => { await sb.from('banners').update({ is_active: !b.is_active }).eq('id', b.id); r.refresh(); }}>{b.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button>
        <button className="text-red-500 underline" onClick={async () => { if (confirm('Hapus banner ini?')) { await sb.from('banners').delete().eq('id', b.id); r.refresh(); } }}>Hapus</button></span></li>)}</ul>
    <p className="text-neutral-500">Banner dengan urutan terkecil yang aktif tampil sebagai hero di Homepage.</p></div>);
}

export function SettingsForm({ settings }: { settings: Record<string, any> }) {
  const sb = createClient(); const r = useRouter(); const [msg, setMsg] = useState('');
  const [store, setStore] = useState({ name: '', tagline: '', address: '', email: '', phone: '', ...settings.store });
  const [wa, setWa] = useState({ number: '', message: '', ...settings.whatsapp }); const [soc, setSoc] = useState({ instagram: '', tiktok: '', facebook: '', youtube: '', ...settings.social });
  const [banks, setBanks] = useState<any[]>(settings.bank_accounts ?? []); const [pol, setPol] = useState({ returns: '', warranty: '', ...settings.policies });
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(''); if (wa.number && !/^\d{8,15}$/.test(wa.number)) return setMsg('Nomor WhatsApp harus angka saja dengan kode negara, contoh 6281234567890.');
    const clean = banks.filter((b) => b.bank && b.account_number && b.account_name);
    const { error } = await sb.from('site_settings').upsert([{ key: 'store', value: store }, { key: 'whatsapp', value: wa }, { key: 'social', value: soc }, { key: 'bank_accounts', value: clean }, { key: 'policies', value: pol }]);
    setMsg(error ? 'Gagal menyimpan pengaturan.' : 'Pengaturan tersimpan.'); if (!error) r.refresh();
  }
  const fld = (o: any, set: any, k: string, ph: string) => <input key={k} className={i} placeholder={ph} value={o[k] ?? ''} onChange={(e) => set({ ...o, [k]: e.target.value })} />;
  return (<form onSubmit={save} className="max-w-2xl space-y-6 text-sm">
    <fieldset className="grid gap-2 md:grid-cols-2"><legend className="mb-2 font-semibold">Toko</legend>{fld(store, setStore, 'name', 'Nama toko')}{fld(store, setStore, 'tagline', 'Tagline')}{fld(store, setStore, 'email', 'Email')}{fld(store, setStore, 'phone', 'Telepon')}{fld(store, setStore, 'address', 'Alamat')}</fieldset>
    <fieldset className="grid gap-2 md:grid-cols-2"><legend className="mb-2 font-semibold">WhatsApp</legend>{fld(wa, setWa, 'number', 'Nomor (6281234567890)')}{fld(wa, setWa, 'message', 'Pesan awal')}</fieldset>
    <fieldset className="grid gap-2 md:grid-cols-2"><legend className="mb-2 font-semibold">Sosial media</legend>{['instagram', 'tiktok', 'facebook', 'youtube'].map((k) => fld(soc, setSoc, k, `URL ${k}`))}</fieldset>
    <fieldset className="space-y-2"><legend className="mb-2 font-semibold">Rekening bank (untuk transfer manual)</legend>
      {banks.map((b, n) => <div key={n} className="grid gap-2 md:grid-cols-4">{['bank', 'account_number', 'account_name'].map((k) => <input key={k} className={i} placeholder={k === 'bank' ? 'Bank' : k === 'account_number' ? 'No. rekening' : 'Atas nama'} value={b[k] ?? ''} onChange={(e) => setBanks(banks.map((x, y) => y === n ? { ...x, [k]: e.target.value } : x))} />)}
        <button type="button" className="text-red-500 underline" onClick={() => setBanks(banks.filter((_, y) => y !== n))}>Hapus</button></div>)}
      <button type="button" className="border px-3 py-1" onClick={() => setBanks([...banks, { bank: '', account_number: '', account_name: '' }])}>+ Rekening</button></fieldset>
    <fieldset className="space-y-2"><legend className="mb-2 font-semibold">Kebijakan</legend><textarea rows={2} className={i + ' w-full'} placeholder="Kebijakan retur" value={pol.returns} onChange={(e) => setPol({ ...pol, returns: e.target.value })} /><textarea rows={2} className={i + ' w-full'} placeholder="Garansi" value={pol.warranty} onChange={(e) => setPol({ ...pol, warranty: e.target.value })} /></fieldset>
    <button className="bg-accent px-6 py-2 font-semibold text-white">Simpan</button>{msg && <span role="status" className="ml-3">{msg}</span>}</form>);
}
