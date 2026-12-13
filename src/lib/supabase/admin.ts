// HANYA untuk server (API route / server action). Jangan impor dari komponen client.
import { createClient } from '@supabase/supabase-js';
export const createAdminClient = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
