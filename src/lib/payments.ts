import type { SupabaseClient } from '@supabase/supabase-js';
// Idempoten: hanya order berstatus pending_payment yang diubah menjadi paid.
export async function markPaid(admin: SupabaseClient, orderId: string, ref?: string) {
  const { data } = await admin.from('orders').update({ status: 'paid', payment_status: 'paid' }).eq('id', orderId).eq('status', 'pending_payment').select('id');
  if (data?.length) await admin.from('payments').update({ status: 'paid', paid_at: new Date().toISOString(), gateway_ref: ref ?? null }).eq('order_id', orderId);
  return !!data?.length;
}
