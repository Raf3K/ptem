import { createClient } from '@/lib/supabase/server';
import { StockEditor } from '@/components/admin-actions';
export const dynamic = 'force-dynamic';
export default async function Inventory({ searchParams }: { searchParams: { low?: string } }) {
  const sb = createClient();
  const { data } = await sb.from('product_variants').select('id,sku,stock,low_stock_threshold,products(name),colors(name),shoe_sizes(eu)').order('stock').limit(200);
  const rows = (data ?? []).filter((v: any) => searchParams.low !== '1' || v.stock <= v.low_stock_threshold);
  const { data: logs } = await sb.from('inventory_logs').select('id,change_qty,stock_after,reason,created_at,product_variants(sku)').order('created_at', { ascending: false }).limit(10);
  return (<div className="space-y-8 text-sm"><div className="flex items-center justify-between"><h1 className="font-serif text-3xl">Inventori</h1><a className="underline" href={searchParams.low === '1' ? '/admin/inventory' : '/admin/inventory?low=1'}>{searchParams.low === '1' ? 'Tampilkan semua' : 'Hanya stok menipis'}</a></div>
    <ul className="divide-y dark:divide-neutral-800">{rows.map((v: any) => <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span>{v.products?.name} - {v.colors?.name}, EU {v.shoe_sizes?.eu} <span className="text-neutral-500">({v.sku})</span></span><StockEditor id={v.id} stock={v.stock} /></li>)}</ul>
    <section><h2 className="mb-2 font-semibold">Riwayat stok terbaru</h2>{logs?.map((l: any) => <p key={l.id} className="border-b py-1 dark:border-neutral-800">{l.product_variants?.sku}: {l.change_qty > 0 ? '+' : ''}{l.change_qty} jadi {l.stock_after} ({l.reason}) - {new Date(l.created_at).toLocaleString('id-ID')}</p>)}</section></div>);
}
