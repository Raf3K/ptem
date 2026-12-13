import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
const nav = [['Dashboard', '/admin'], ['Pesanan', '/admin/orders'], ['Inventori', '/admin/inventory'], ['Produk', '/admin/products'], ['Kategori', '/admin/categories'], ['Brand', '/admin/brands'], ['Voucher', '/admin/vouchers'], ['Flash Sale', '/admin/flash-sales'], ['Banner', '/admin/banners'], ['Laporan', '/admin/reports'], ['Review', '/admin/reviews'], ['Chat', '/admin/chat'], ['Pelanggan', '/admin/customers'], ['Pengaturan', '/admin/settings']];
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await requireAdmin())) redirect('/'); // lapis kedua setelah middleware; RLS lapis ketiga
  return (<div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 md:grid-cols-[180px_1fr]">
    <nav className="flex gap-4 text-sm md:flex-col"><Link href="/admin" className="hidden md:block"><Image src="/logo-black.svg" alt="BLACK LOVE" width={150} height={25} unoptimized className="dark:hidden" /><Image src="/logo-white.svg" alt="" aria-hidden width={150} height={25} unoptimized className="hidden dark:block" /><span className="text-xs text-neutral-500">Panel Admin</span></Link>{nav.map(([t, h]) => <Link key={h} href={h} className="hover:text-accent">{t}</Link>)}</nav><div className="min-w-0">{children}</div></div>);
}
