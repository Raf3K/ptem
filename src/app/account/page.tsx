import { createClient } from '@/lib/supabase/server';
import { ProfileForm } from '@/components/account-actions';
export default async function AccountPage() {
  const sb = createClient(); const { data: { user } } = await sb.auth.getUser();
  const { data: p } = await sb.from('profiles').select('*').eq('id', user!.id).single();
  return <><h1 className="mb-6 font-serif text-3xl">Profil</h1><ProfileForm profile={p} /></>;
}
