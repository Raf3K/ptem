import { createClient } from '@/lib/supabase/server';
import { getReport, REPORT_TYPES } from '@/lib/reports';
import { rupiah } from '@/lib/utils';
export const dynamic = 'force-dynamic';
export default async function Reports({ searchParams: q }: { searchParams: Record<string, string | undefined> }) {
  const type = q.type && REPORT_TYPES[q.type] ? q.type : 'sales'; const to = q.to ?? new Date().toISOString().slice(0, 10); const from = q.from ?? new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const rep = await getReport(createClient(), type, from, to); const f = 'rounded border border-neutral-300 bg-transparent px-2 py-1 text-sm dark:border-neutral-700';
  return (<div className="space-y-6 text-sm"><h1 className="font-serif text-3xl">Laporan</h1>
    <form action="/api/admin/reports" className="flex flex-wrap items-end gap-2"><select name="type" defaultValue={type} className={f}>{Object.entries(REPORT_TYPES).map(([k, v]) => <option key={k} value={k} className="text-black">{v}</option>)}</select>
      <input type="date" name="from" defaultValue={from} className={f} /><input type="date" name="to" defaultValue={to} className={f} />
      <button formAction="/admin/reports" className="border px-3 py-1">Tampilkan</button>
      <button name="format" value="xlsx" className="bg-green-700 px-3 py-1 text-white">Export Excel</button><button name="format" value="pdf" className="bg-accent px-3 py-1 text-white">Export PDF</button></form>
    {rep && <div className="overflow-x-auto"><p className="mb-2 text-neutral-500">{rep.title} &middot; {rep.rows.length} baris (pratinjau 50 baris pertama)</p>
      <table className="w-full text-left"><thead><tr>{rep.columns.map((c) => <th key={c.key} className="border-b p-2 dark:border-neutral-800">{c.header}</th>)}</tr></thead>
        <tbody>{rep.rows.slice(0, 50).map((r, n) => <tr key={n} className={r.order_number === 'TOTAL' ? 'font-semibold' : ''}>{rep.columns.map((c) => <td key={c.key} className="border-b p-2 dark:border-neutral-800">{c.money ? rupiah(Number(r[c.key]) || 0) : String(r[c.key] ?? '')}</td>)}</tr>)}</tbody></table></div>}</div>);
}
