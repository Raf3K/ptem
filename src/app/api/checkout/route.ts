import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { quote } from '@/lib/shipping';
import { rateLimit } from '@/lib/rate-limit';
import { createSnap, midtransEnabled } from '@/lib/midtrans';

const schema = z.object({
  items: z.array(z.object({ variantId: z.string().uuid(), qty: z.number().int().min(1).max(20) })).min(1).max(30),
  address: z.object({
    recipient_name: z.string().trim().min(2).max(100), phone: z.string().regex(/^[0-9+\-\s]{8,16}$/),
    province: z.string().trim().min(2).max(60), city: z.string().trim().min(2).max(60), district: z.string().trim().min(2).max(60),
    subdistrict: z.string().trim().min(2).max(60), postal_code: z.string().regex(/^\d{5}$/), full_address: z.string().trim().min(5).max(300),
  }),
  shippingId: z.string().max(40),
  paymentMethod: z.enum(['bank_transfer', 'virtual_account', 'qris', 'ewallet', 'card', 'cod']),
  voucherCode: z.string().max(30).nullish(), notes: z.string().max(300).nullish(),
});

export async function POST(req: Request) {
  const { data: { user } } = await createClient().auth.getUser();
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
  const { data: prof } = await createClient().from('profiles').select('is_active').eq('id', user.id).single();
  if (!prof?.is_active) return NextResponse.json({ error: 'Akun kamu dinonaktifkan. Hubungi customer service.' }, { status: 403 });
  if (!rateLimit(`checkout:${user.id}`, 8)) return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar.' }, { status: 429 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data checkout belum lengkap atau tidak valid.' }, { status: 400 });
  const d = parsed.data; const admin = createAdminClient();

  // Sinkronkan keranjang database dengan isi checkout (harga TIDAK diambil dari client).
  let { data: cart } = await admin.from('carts').select('id').eq('user_id', user.id).maybeSingle();
  if (!cart) cart = (await admin.from('carts').insert({ user_id: user.id }).select('id').single()).data;
  const merged = new Map<string, number>();
  d.items.forEach((i) => merged.set(i.variantId, Math.min(20, (merged.get(i.variantId) ?? 0) + i.qty)));
  await admin.from('cart_items').delete().eq('cart_id', cart!.id);
  const ins = await admin.from('cart_items').insert(Array.from(merged, ([variant_id, quantity]) => ({ cart_id: cart!.id, variant_id, quantity })));
  if (ins.error) return NextResponse.json({ error: 'Ada produk di keranjang yang sudah tidak tersedia.' }, { status: 400 });

  const qty = Array.from(merged.values()).reduce((a, b) => a + b, 0);
  const ship = quote(d.address.province, qty).find((o) => o.id === d.shippingId);
  if (!ship) return NextResponse.json({ error: 'Layanan pengiriman tidak valid.' }, { status: 400 });

  const { data: orderId, error } = await admin.rpc('create_order', {
    p_user_id: user.id, p_address: d.address, p_courier: ship.courier, p_service: ship.service, p_shipping_cost: ship.cost,
    p_estimated_days: ship.etd, p_payment_method: d.paymentMethod, p_voucher_code: d.voucherCode || null, p_notes: d.notes || null, p_cart_item_ids: null,
  });
  if (error) return NextResponse.json({ error: error.message.replace(/^.*?:\s*/, '') || 'Gagal membuat pesanan.' }, { status: 400 });

  const { data: order } = await admin.from('orders').select('order_number,total,customer_email').eq('id', orderId).single();
  let redirectUrl: string | undefined;
  if (!['cod', 'bank_transfer'].includes(d.paymentMethod) && midtransEnabled() && order) {
    try {
      const snap = await createSnap({ orderNumber: order.order_number, total: order.total, method: d.paymentMethod, name: d.address.recipient_name, email: order.customer_email, phone: d.address.phone });
      await admin.from('payments').update({ gateway_ref: snap.token, gateway_payload: snap }).eq('order_id', orderId);
      redirectUrl = snap.redirect_url;
    } catch { /* order tetap dibuat; user bisa mencoba bayar ulang dari halaman pembayaran */ }
  }
  return NextResponse.json({ orderNumber: order!.order_number, redirectUrl });
}
