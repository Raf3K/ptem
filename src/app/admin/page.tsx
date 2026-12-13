import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { SalesChart } from '@/components/sales-chart';
import { rupiah } from '@/lib/utils';
import { STATUS_LABEL } from '@/lib/order-status';
export const dynamic = 'force-dynamic';
export default async function Dashboard({ searchParams }: { searchParams: { period?: string } }) {
  const sb = createClient(); const period = ['day', 'week', 'month'].includes(searchParams.period ?? '') ? searchParams.period! : 'day';
  const days = period === 'day' ? 30 : period === 'week' ? 84 : 365; const to = new Date(); const from = new Date(Date.now() - days * 864e5);
  const args = { p_from: from.toISOString(), p_to: to.toISOString() };
  const [stats, series, top, low, recent] = await Promise.all([
    sb.rpc('admin_dashboard_stats'), sb.rpc('admin_sales_series', { p_period: period, ...args }), sb.rpc('admin_top_products', { p_limit: 5, ...args }),
    sb.from('v_low_stock').select('*').order('stock').limit(8), sb.from('orders').select('order_number,total,status,created_at').order('created_at', { ascending: false }).limit(8)]);
  const s: any = stats.data ?? {};
  const cards: [string, string | number][] = [['Pendapatan', rupiah(s.total_revenue ?? 0)], ['Transaksi', s.total_transactions ?? 0], ['Pesanan', s.total_orders ?? 0], ['Produk', s.total_products ?? 0], ['Pelanggan', s.total_customers ?? 0], ['Menunggu bayar', s.pending_payment_orders ?? 0], ['Diproses', s.processing_orders ?? 0], ['Stok menipis', s.low_stock_count ?? 0]];
  return (<div className="space-y-8"><h1 className="font-serif text-3xl">Dashboard</h1>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{cards.map(([l, v]) => <div key={l} className="rounded border p-4 dark:border-neutral-800"><p className="text-xs text-neutral-500">{l}</p><p className="text-xl font-semibold">{v}</p></div>)}</div>
    <section><div className="mb-2 flex gap-3 text-sm"><b>Penjualan</b>{[['day', 'Harian'], ['week', 'Mingguan'], ['month', 'Bulanan']].map(([k, l]) => <Link key={k} href={`/admin?period=${k}`} className={period === k ? 'underline' : 'text-neutral-500'}>{l}</Link>)}</div>
      <SalesChart data={(series.data ?? []).map((r: any) => ({ bucket: r.bucket, revenue: Number(r.revenue) }))} /></section>
    <div className="grid gap-8 md:grid-cols-2 text-sm">
      <section><h2 className="mb-2 font-semibold">Produk terlaris</h2>{(top.data ?? []).map((t: any) => <p key={t.product_id} className="flex justify-between border-b py-1 dark:border-neutral-800"><span>{t.product_name}</span><span>{t.qty} terjual</span></p>)}</section>
      <section><h2 className="mb-2 font-semibold">Stok menipis</h2>{(low.data ?? []).map((l: any) => <p key={l.variant_id} className="flex justify-between border-b py-1 dark:border-neutral-800"><span>{l.product_name} ({l.color_name}, EU {l.size_eu})</span><span className={l.stock === 0 ? 'text-red-500' : ''}>{l.stock}</span></p>)}</section></div>
    <section className="text-sm"><h2 className="mb-2 font-semibold">Transaksi terbaru</h2>{recent.data?.map((o) => <Link key={o.order_number} href={`/admin/orders/${o.order_number}`} className="flex justify-between border-b py-1 hover:text-accent dark:border-neutral-800"><span>{o.order_number}</span><span>{STATUS_LABEL[o.status]}</span><span>{rupiah(o.total)}</span></Link>)}</section></div>);
}
