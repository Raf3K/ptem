import { createClient } from './supabase/server';
export async function requireAdmin() {
  const sb = createClient(); const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data: p } = await sb.from('profiles').select('role,is_active').eq('id', user.id).single();
  return p && p.is_active && ['admin', 'super_admin'].includes(p.role) ? { sb, user } : null;
}
