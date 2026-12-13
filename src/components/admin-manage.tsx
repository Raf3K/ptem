'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';
import { uploadImage } from '@/lib/upload';
import { slugify } from '@/lib/utils';
const i = 'rounded border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700';

// CRUD sederhana untuk categories / brands
export function TaxonomyManager({ table, items }: { table: 'categories' | 'brands'; items: any[] }) {
  const sb = createClient(); const r = useRouter(); const imgCol = table === 'brands' ? 'logo_url' : 'image_url';
  const [name, setName] = useState(''); const [file, setFile] = useState<File | null>(null); const [msg, setMsg] = useState('');
  async function add(e: React.FormEvent) {
    e.preventDefault(); setMsg('');
    try {
      const url = file ? (await uploadImage(sb, 'product-images', table, file)).url : null;
      const row: any = { name: name.trim(), slug: slugify(name), [imgCol]: url }; if (table === 'categories') row.sort_order = items.length + 1;
      const { error } = await sb.from(table).insert(row); if (error) throw new Error(error.code === '23505' ? 'Nama sudah dipakai.' : 'Gagal menyimpan.');
      setName(''); setFile(null); r.refresh();
    } catch (err: any) { setMsg(err.message); }
  }
  return (<div className="space-y-6 text-sm"><form onSubmit={add} className="flex flex-wrap items-center gap-2"><input required minLength={2} className={i} placeholder="Nama" value={name} onChange={(e) => setName(e.target.value)} />
    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /><button className="bg-accent px-4 py-2 font-semibold text-white">Tambah</button>{msg && <span role="alert" className="text-red-500">{msg}</span>}</form>
    <ul className="divide-y dark:divide-neutral-800">{items.map((x) => <li key={x.id} className="flex items-center justify-between py-2"><span className="flex items-center gap-3"><span className="relative h-10 w-10 overflow-hidden rounded bg-neutral-100 dark:bg-neutral-900">{x[imgCol] && <Image src={x[imgCol]} alt="" fill unoptimized className="object-cover" />}</span>{x.name} <span className="text-neutral-500">/{x.slug}</span></span>
      <span className="flex gap-3"><button className="underline" onClick={async () => { await sb.from(table).update({ is_active: !x.is_active }).eq('id', x.id); r.refresh(); }}>{x.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button>
        <button className="text-red-500 underline" onClick={async () => { if (confirm(`Hapus "${x.name}"? Produk terkait akan kehilangan ${table === 'brands' ? 'brand' : 'kategori'}.`)) { await sb.from(table).delete().eq('id', x.id); r.refresh(); } }}>Hapus</button></span></li>)}</ul></div>);
}

export function VoucherManager({ items }: { items: any[] }) {
  const sb = createClient(); const r = useRouter(); const [msg, setMsg] = useState('');
  const [f, setF] = useState({ code: '', type: 'percent', value: '', min_purchase: '0', max_discount: '', usage_limit: '', start_at: '', end_at: '' });
  async function add(e: React.FormEvent) {
    e.preventDefault(); setMsg(''); const value = Number(f.value);
    if (!(value > 0) || (f.type === 'percent' && value > 100)) return setMsg('Nilai voucher tidak valid.');
    const { error } = await sb.from('vouchers').insert({ code: f.code.trim().toUpperCase(), type: f.type, value, min_purchase: Number(f.min_purchase) || 0, max_discount: f.max_discount ? Number(f.max_discount) : null,
      usage_limit: f.usage_limit ? Number(f.usage_limit) : null, start_at: f.start_at || null, end_at: f.end_at || null });
    if (error) return setMsg(error.code === '23505' ? 'Kode sudah ada.' : 'Gagal menyimpan voucher.'); setF({ ...f, code: '', value: '' }); r.refresh();
  }
  const s = (k: string) => ({ value: (f as any)[k], onChange: (e: any) => setF({ ...f, [k]: e.target.value }) });
  return (<div className="space-y-6 text-sm"><form onSubmit={add} className="grid gap-2 md:grid-cols-4"><input required className={i} placeholder="Kode" {...s('code')} />
    <select className={i} {...s('type')}><option value="percent" className="text-black">Persen</option><option value="fixed" className="text-black">Nominal</option></select>
    <input required type="number" className={i} placeholder="Nilai" {...s('value')} /><input type="number" className={i} placeholder="Min. belanja" {...s('min_purchase')} />
    <input type="number" className={i} placeholder="Maks. potongan" {...s('max_discount')} /><input type="number" className={i} placeholder="Kuota" {...s('usage_limit')} />
    <input type="datetime-local" className={i} {...s('start_at')} /><input type="datetime-local" className={i} {...s('end_at')} />
    <button className="bg-accent px-4 py-2 font-semibold text-white md:col-span-4">Tambah Voucher</button>{msg && <p role="alert" className="text-red-500 md:col-span-4">{msg}</p>}</form>
    <ul className="divide-y dark:divide-neutral-800">{items.map((v) => <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><b>{v.code}</b> {v.type === 'percent' ? `${v.value}%` : `Rp${v.value.toLocaleString('id-ID')}`} &middot; min Rp{v.min_purchase.toLocaleString('id-ID')} &middot; terpakai {v.used_count}{v.usage_limit ? `/${v.usage_limit}` : ''}</span>
      <span className="flex gap-3"><button className="underline" onClick={async () => { await sb.from('vouchers').update({ is_active: !v.is_active }).eq('id', v.id); r.refresh(); }}>{v.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button>
        <button className="text-red-500 underline" onClick={async () => { if (confirm('Hapus voucher ini?')) { await sb.from('vouchers').delete().eq('id', v.id); r.refresh(); } }}>Hapus</button></span></li>)}</ul></div>);
}
