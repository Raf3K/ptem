import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => request.cookies.getAll(),
      setAll(list: { name: string; value: string; options?: any }[]) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      } },
  });
  const { data: { user } } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  const needsLogin = path.startsWith("/invoice") || path.startsWith('/admin') || path.startsWith('/account') || path.startsWith('/checkout');
  if (needsLogin && !user) {
    const url = request.nextUrl.clone(); url.pathname = '/login'; url.searchParams.set('next', path);
    return NextResponse.redirect(url);
  }
  if (path.startsWith('/admin') && user) {
    const { data: p } = await supabase.from('profiles').select('role,is_active').eq('id', user.id).single();
    if (!p || !p.is_active || !['admin', 'super_admin'].includes(p.role)) return NextResponse.redirect(new URL('/', request.url));
  }
  return response;
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)'] };
