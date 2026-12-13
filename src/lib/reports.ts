import type { SupabaseClient } from '@supabase/supabase-js';
export type Report = { title: string; columns: { header: string; key: string; money?: boolean }[]; rows: Record<string, any>[] };
export const REPORT_TYPES: Record<string, string> = { sales: 'Penjualan & Pendapatan', products: 'Produk Terlaris', inventory: 'Stok', customers: 'Pelanggan', transactions: 'Transaksi Pembayaran' };
const d = (v?: string | null) => (v ? new Date(v).toLocaleDateString('id-ID') : '-');
const sum = (rows: any[], k: string) => rows.reduce((a, r) => a + (Number(r[k]) || 0), 0);

export async function getReport(sb: SupabaseClient, type: string, from: string, to: string): Promise<Report | null> {
  const f = `${from}T00:00:00+07:00`, t = `${to}T23:59:59+07:00`;
  if (type === 'sales') {
    const { data } = await sb.from('orders').select('order_number,created_at,status,subtotal,discount_amount,shipping_cost,total,address,order_items(unit_cost,quantity)')
      .not('status', 'in', '(pending_payment,cancelled)').gte('created_at', f).lte('created_at', t).order('created_at').limit(5000);
    const rows = (data ?? []).map((o: any) => ({ order_number: o.order_number, date: d(o.created_at), customer: o.address?.recipient_name ?? '-', status: o.status, subtotal: o.subtotal, discount: o.discount_amount, shipping: o.shipping_cost, total: o.total,
      profit: o.subtotal - o.discount_amount - o.order_items.reduce((a: number, i: any) => a + i.unit_cost * i.quantity, 0) }));
    rows.push({ order_number: 'TOTAL', date: '', customer: `${data?.length ?? 0} pesanan`, status: '', subtotal: sum(rows, 'subtotal'), discount: sum(rows, 'discount'), shipping: sum(rows, 'shipping'), total: sum(rows, 'total'), profit: sum(rows, 'profit') });
    return { title: 'Laporan Penjualan', rows, columns: [{ header: 'No. Pesanan', key: 'order_number' }, { header: 'Tanggal', key: 'date' }, { header: 'Pelanggan', key: 'customer' }, { header: 'Status', key: 'status' },
      { header: 'Subtotal', key: 'subtotal', money: true }, { header: 'Diskon', key: 'discount', money: true }, { header: 'Ongkir', key: 'shipping', money: true }, { header: 'Total', key: 'total', money: true }, { header: 'Keuntungan', key: 'profit', money: true }] };
  }
  if (type === 'products') {
    const { data } = await sb.rpc('admin_top_products', { p_limit: 100, p_from: f, p_to: t });
    return { title: 'Laporan Produk Terlaris', rows: data ?? [], columns: [{ header: 'Produk', key: 'product_name' }, { header: 'Terjual', key: 'qty' }, { header: 'Pendapatan', key: 'revenue', money: true }] };
  }
  if (type === 'inventory') {
    const { data } = await sb.from('product_variants').select('sku,stock,low_stock_threshold,products(name),colors(name),shoe_sizes(eu)').order('stock').limit(5000);
    const rows = (data ?? []).map((v: any) => ({ product: v.products?.name, color: v.colors?.name, size: `EU ${v.shoe_sizes?.eu}`, sku: v.sku, stock: v.stock, min: v.low_stock_threshold, status: v.stock === 0 ? 'Habis' : v.stock <= v.low_stock_threshold ? 'Menipis' : 'Aman' }));
    return { title: 'Laporan Stok', rows, columns: [{ header: 'Produk', key: 'product' }, { header: 'Warna', key: 'color' }, { header: 'Ukuran', key: 'size' }, { header: 'SKU', key: 'sku' }, { header: 'Stok', key: 'stock' }, { header: 'Batas minimum', key: 'min' }, { header: 'Status', key: 'status' }] };
  }
  if (type === 'customers') {
    const { data } = await sb.from('profiles').select('full_name,email,phone,created_at,is_active,orders(total,status)').eq('role', 'customer').gte('created_at', f).lte('created_at', t).order('created_at').limit(5000);
    const rows = (data ?? []).map((p: any) => { const ok = p.orders.filter((o: any) => !['pending_payment', 'cancelled'].includes(o.status));
      return { name: p.full_name ?? '-', email: p.email, phone: p.phone ?? '-', joined: d(p.created_at), orders: ok.length, spent: sum(ok, 'total'), active: p.is_active ? 'Aktif' : 'Nonaktif' }; });
    return { title: 'Laporan Pelanggan', rows, columns: [{ header: 'Nama', key: 'name' }, { header: 'Email', key: 'email' }, { header: 'Telepon', key: 'phone' }, { header: 'Bergabung', key: 'joined' }, { header: 'Pesanan', key: 'orders' }, { header: 'Total belanja', key: 'spent', money: true }, { header: 'Status', key: 'active' }] };
  }
  if (type === 'transactions') {
    const { data } = await sb.from('payments').select('method,status,amount,paid_at,created_at,orders(order_number)').gte('created_at', f).lte('created_at', t).order('created_at').limit(5000);
    const rows = (data ?? []).map((p: any) => ({ order_number: p.orders?.order_number, date: d(p.created_at), method: p.method, status: p.status, amount: p.amount, paid: d(p.paid_at) }));
    return { title: 'Laporan Transaksi Pembayaran', rows, columns: [{ header: 'No. Pesanan', key: 'order_number' }, { header: 'Tanggal', key: 'date' }, { header: 'Metode', key: 'method' }, { header: 'Status', key: 'status' }, { header: 'Nominal', key: 'amount', money: true }, { header: 'Dibayar', key: 'paid' }] };
  }
  return null;
}
