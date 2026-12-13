import { createClient } from '@/lib/supabase/server';
import { SettingsForm } from '@/components/admin-content';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const { data } = await createClient().from('site_settings').select('key,value');
  return <><h1 className="mb-4 font-serif text-3xl">Pengaturan Situs</h1><SettingsForm settings={Object.fromEntries((data ?? []).map((r) => [r.key, r.value]))} /></>;
}
