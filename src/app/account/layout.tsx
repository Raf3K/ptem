import Link from 'next/link';
import { LogoutButton } from '@/components/account-actions';
const nav = [['Profil', '/account'], ['Pesanan', '/account/orders'], ['Alamat', '/account/addresses'], ['Wishlist', '/account/wishlist'], ['Notifikasi', '/account/notifications']];
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (<div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[200px_1fr]">
    <nav className="flex gap-4 text-sm md:flex-col">{nav.map(([t, h]) => <Link key={h} href={h} className="hover:text-accent">{t}</Link>)}<LogoutButton /></nav><div>{children}</div></div>);
}
