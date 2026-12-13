import { createClient } from '@/lib/supabase/server';
export async function WhatsAppButton() {
  const { data } = await createClient().from('site_settings').select('value').eq('key', 'whatsapp').maybeSingle();
  const n = (data?.value as any)?.number || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER; if (!n) return null;
  const msg = (data?.value as any)?.message || 'Halo BLACK LOVE, saya ingin bertanya.';
  return <a href={`https://wa.me/${n}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" className="fixed bottom-5 right-5 z-50 rounded-full bg-green-600 px-4 py-3 text-sm font-semibold text-white shadow-lg print:hidden">WhatsApp</a>;
}
