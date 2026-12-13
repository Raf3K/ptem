'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';
import { uploadImage } from '@/lib/upload';
const i = 'w-full rounded border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700';
export function LogoutButton() {
  const r = useRouter();
  return <button className="text-left text-neutral-500" onClick={async () => { await createClient().auth.signOut(); r.push('/'); r.refresh(); }}>Keluar</button>;
}
export function ProfileForm({ profile }: { profile: any }) {
  const sb = createClient(); const [name, setName] = useState(profile.full_name ?? ''); const [phone, setPhone] = useState(profile.phone ?? ''); const [pw, setPw] = useState(''); const [msg, setMsg] = useState(''); const [av, setAv] = useState<string | null>(profile.avatar_url);
  async function save(e: React.FormEvent) { e.preventDefault(); const { error } = await sb.from('profiles').update({ full_name: name.trim(), phone: phone.trim() }).eq('id', profile.id); setMsg(error ? 'Gagal menyimpan profil.' : 'Profil disimpan.'); }
  async function avatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    try { const { url } = await uploadImage(sb, 'avatars', profile.id, file, 2); await sb.from('profiles').update({ avatar_url: url }).eq('id', profile.id); setAv(url); setMsg('Foto profil diperbarui.'); } catch (err: any) { setMsg(err.message); }
  }
  async function changePw(e: React.FormEvent) { e.preventDefault(); const { error } = await sb.auth.updateUser({ password: pw }); setMsg(error ? 'Gagal mengubah kata sandi.' : 'Kata sandi diubah.'); setPw(''); }
  return (<div className="max-w-md space-y-8">
    <form onSubmit={save} className="space-y-3"><div className="flex items-center gap-4"><span className="relative h-20 w-20 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800"><Image src={av ?? '/images/ui/avatar-placeholder.svg'} alt="Foto profil" fill unoptimized className="object-cover" /></span><label className="cursor-pointer text-sm underline">Ganti foto<input type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={avatar} /></label></div><p className="text-sm text-neutral-500">{profile.email}</p><input className={i} value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama lengkap" required minLength={2} /><input className={i} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="No. telepon" pattern="[0-9+\-\s]{8,16}" /><button className="bg-accent px-5 py-2 text-sm font-semibold text-white">Simpan</button></form>
    <form onSubmit={changePw} className="space-y-3"><input type="password" minLength={8} required className={i} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Kata sandi baru (min. 8 karakter)" /><button className="border px-5 py-2 text-sm">Ubah Kata Sandi</button></form>
    {msg && <p role="status" className="text-sm">{msg}</p>}</div>);
}
export function CancelOrderButton({ orderId }: { orderId: string }) {
  const r = useRouter(); const [err, setErr] = useState('');
  return (<div><button className="border border-red-500 px-4 py-2 text-sm text-red-500" onClick={async () => { if (!confirm('Batalkan pesanan ini?')) return; const { error } = await createClient().rpc('cancel_order', { p_order_id: orderId, p_reason: 'Dibatalkan oleh pelanggan' }); if (error) setErr(error.message); else r.refresh(); }}>Batalkan Pesanan</button>{err && <p className="mt-1 text-sm text-red-500">{err}</p>}</div>);
}
export function ReviewForm({ orderId, productId, name }: { orderId: string; productId: string; name: string }) {
  const r = useRouter(); const [rating, setRating] = useState(5); const [comment, setComment] = useState(''); const [msg, setMsg] = useState(''); const [files, setFiles] = useState<File[]>([]);
  async function go(e: React.FormEvent) { e.preventDefault(); const sb = createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) return;
    let photos: string[] = [];
    try { for (const f of files.slice(0, 3)) photos.push((await uploadImage(sb, 'review-photos', user.id, f, 3)).url); } catch (err: any) { return setMsg(err.message); }
    const { error } = await sb.from('reviews').insert({ user_id: user.id, product_id: productId, order_id: orderId, rating, comment: comment.trim().slice(0, 1000), photos });
    if (error) setMsg('Gagal mengirim ulasan.'); else r.refresh(); }
  return (<form onSubmit={go} className="space-y-2 rounded border p-3 text-sm dark:border-neutral-800"><p className="font-semibold">Ulas: {name}</p>
    <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className={i}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n} className="text-black">{'★'.repeat(n)}</option>)}</select>
    <textarea className={i} rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Ceritakan pengalamanmu" /><input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 3))} /><p className="text-xs text-neutral-500">Foto opsional, maksimal 3 (masing-masing 3 MB).</p><button className="bg-accent px-4 py-1.5 font-semibold text-white">Kirim Ulasan</button>{msg && <p>{msg}</p>}</form>);
}
export function RemoveWishlist({ id }: { id: string }) {
  const r = useRouter(); return <button className="text-xs text-neutral-500 underline" onClick={async () => { await createClient().from('wishlists').delete().eq('id', id); r.refresh(); }}>Hapus</button>;
}
export function MarkAllRead() {
  const r = useRouter(); return <button className="text-sm underline" onClick={async () => { await createClient().from('notifications').update({ is_read: true }).eq('is_read', false); r.refresh(); }}>Tandai semua dibaca</button>;
}
export function PrintButton() { return <button onClick={() => window.print()} className="bg-accent px-4 py-2 text-sm text-white print:hidden">Cetak / Simpan PDF</button>; }

const AF: [string, string][] = [['recipient_name', 'Nama penerima'], ['phone', 'No. telepon'], ['province', 'Provinsi'], ['city', 'Kota/Kabupaten'], ['district', 'Kecamatan'], ['subdistrict', 'Kelurahan'], ['postal_code', 'Kode pos']];
const AE = { id: '', label: 'Rumah', recipient_name: '', phone: '', province: '', city: '', district: '', subdistrict: '', postal_code: '', full_address: '', is_default: false };
export function AddressManager({ addresses }: { addresses: any[] }) {
  const sb = createClient(); const r = useRouter(); const [f, setF] = useState<any>(AE); const [msg, setMsg] = useState('');
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg('');
    if (!/^[0-9+\-\s]{8,16}$/.test(f.phone)) return setMsg('Nomor telepon tidak valid.'); if (!/^\d{5}$/.test(f.postal_code)) return setMsg('Kode pos harus 5 digit.');
    const { data: { user } } = await sb.auth.getUser(); if (!user) return; const { id, ...row } = f;
    const { error } = id ? await sb.from('addresses').update(row).eq('id', id) : await sb.from('addresses').insert({ ...row, user_id: user.id, is_default: row.is_default || addresses.length === 0 });
    if (error) return setMsg('Gagal menyimpan alamat.'); setF(AE); r.refresh();
  }
  return (<div className="space-y-8 text-sm"><ul className="space-y-3">{addresses.map((a) => <li key={a.id} className="rounded border p-3 dark:border-neutral-800"><p><b>{a.label}</b> {a.is_default && <span className="ml-1 rounded bg-accent px-2 py-0.5 text-xs text-white">Utama</span>}</p>
      <p>{a.recipient_name} ({a.phone})</p><p className="text-neutral-500">{a.full_address}, {a.subdistrict}, {a.district}, {a.city}, {a.province} {a.postal_code}</p>
      <div className="mt-2 flex gap-3 text-xs underline"><button onClick={() => setF({ ...a })}>Ubah</button>{!a.is_default && <button onClick={async () => { await sb.from('addresses').update({ is_default: true }).eq('id', a.id); r.refresh(); }}>Jadikan utama</button>}
        <button className="text-red-500" onClick={async () => { if (confirm('Hapus alamat ini?')) { await sb.from('addresses').delete().eq('id', a.id); r.refresh(); } }}>Hapus</button></div></li>)}
    {!addresses.length && <p className="text-neutral-500">Belum ada alamat tersimpan.</p>}</ul>
    <form onSubmit={save} className="grid gap-2 md:grid-cols-2"><h2 className="font-semibold md:col-span-2">{f.id ? 'Ubah alamat' : 'Tambah alamat'}</h2>
      <input required className={i} placeholder="Label (Rumah, Kantor)" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} />
      {AF.map(([k, l]) => <input key={k} required className={i} placeholder={l} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />)}
      <textarea required className={i + ' md:col-span-2'} placeholder="Alamat lengkap" value={f.full_address} onChange={(e) => setF({ ...f, full_address: e.target.value })} />
      <label className="flex items-center gap-2 md:col-span-2"><input type="checkbox" checked={f.is_default} onChange={(e) => setF({ ...f, is_default: e.target.checked })} />Jadikan alamat utama</label>
      <div className="flex gap-2 md:col-span-2"><button className="bg-accent px-5 py-2 font-semibold text-white">Simpan</button>{f.id && <button type="button" className="border px-4" onClick={() => setF(AE)}>Batal</button>}{msg && <span role="alert" className="self-center text-red-500">{msg}</span>}</div></form></div>);
}
