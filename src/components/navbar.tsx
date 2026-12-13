import Image from 'next/image';
import Link from 'next/link';
import { Heart, User } from 'lucide-react';
import { ThemeToggle } from './theme-toggle';
import { CartLink } from './cart-link';
import { SearchBox } from './search-box';
import { NotifLink } from './notif-link';
const links = [['Home', '/'], ['Shop', '/shop'], ['New Arrivals', '/new-arrivals'], ['Best Sellers', '/best-sellers'], ['Sale', '/sale']];
export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/80 backdrop-blur print:hidden dark:border-neutral-800 dark:bg-neutral-950/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
        <Link href="/" aria-label="BLACK LOVE" className="flex items-center"><Image src="/logo-black.svg" alt="BLACK LOVE" width={150} height={25} priority unoptimized className="dark:hidden" /><Image src="/logo-white.svg" alt="" aria-hidden width={150} height={25} priority unoptimized className="hidden dark:block" /></Link>
        <nav className="hidden gap-5 text-sm lg:flex">{links.map(([t, h]) => <Link key={h} href={h} className="hover:text-accent">{t}</Link>)}</nav>
        <div className="hidden flex-1 md:block md:max-w-xs"><SearchBox /></div>
        <div className="flex items-center gap-4">
          <Link href="/account/wishlist" aria-label="Wishlist"><Heart className="h-5 w-5" /></Link>
          <NotifLink /><CartLink /><Link href="/account" aria-label="Akun"><User className="h-5 w-5" /></Link><ThemeToggle />
        </div>
      </div>
    </header>
  );
}
