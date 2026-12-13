'use client';
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
// Konversi umum (pria/unisex). Panjang kaki dihitung dari rumus yang sama dengan rekomendasi ukuran: cm = EU / 1.5 - 1.5
const ROWS: [number, number, number][] = [[36, 4.5, 3.5], [37, 5, 4], [38, 5.5, 5], [39, 6.5, 6], [40, 7, 6.5], [41, 8, 7], [42, 8.5, 7.5], [43, 9.5, 8.5], [44, 10, 9], [45, 11, 10], [46, 12, 11]];
export function SizeGuide() {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (!open) return; const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false); document.addEventListener('keydown', esc); return () => document.removeEventListener('keydown', esc); }, [open]);
  return (<><button type="button" onClick={() => setOpen(true)} className="text-xs underline">Panduan ukuran</button>
    {open && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-label="Panduan ukuran" onClick={(e) => e.stopPropagation()} className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-white p-6 text-sm text-black dark:bg-neutral-900 dark:text-white">
        <button aria-label="Tutup" className="absolute right-3 top-3" onClick={() => setOpen(false)}><X className="h-5 w-5" /></button>
        <h3 className="mb-3 font-serif text-xl">Panduan Ukuran</h3><p className="mb-3 text-neutral-500">Ukur panjang kaki dari tumit hingga ujung jari terpanjang. Jika berada di antara dua ukuran, pilih yang lebih besar.</p>
        <table className="w-full text-center"><thead><tr className="border-b dark:border-neutral-700"><th className="p-2">EU</th><th>US</th><th>UK</th><th>Kaki (cm)</th></tr></thead>
          <tbody>{ROWS.map(([eu, us, uk]) => <tr key={eu} className="border-b dark:border-neutral-800"><td className="p-1.5">{eu}</td><td>{us}</td><td>{uk}</td><td>{(eu / 1.5 - 1.5).toFixed(1)}</td></tr>)}</tbody></table></div></div>}</>);
}
