import type { Metadata } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import { ThemeProvider } from 'next-themes';
import { Navbar } from '@/components/navbar';
import { NewsletterForm } from '@/components/newsletter-form';
import { WhatsAppButton } from '@/components/whatsapp-button';
import Link from 'next/link';
import { ChatWidget } from '@/components/chat-widget';
import './globals.css';
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair' });
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: { default: 'BLACK LOVE - Sepatu Premium', template: '%s | BLACK LOVE' },
  description: 'Toko sepatu premium BLACK LOVE. Sneakers, running, basket, casual, formal, dan lainnya.',
  openGraph: { siteName: 'BLACK LOVE', type: 'website', locale: 'id_ID' },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={`${inter.variable} ${playfair.variable} font-sans`}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          <Navbar />
          <main>{children}</main>
          <footer className="mt-24 border-t border-neutral-200 px-4 py-12 text-center text-sm text-neutral-500 print:hidden dark:border-neutral-800">
            <h3 className="mb-3 font-serif text-xl text-current">Dapatkan info promo</h3><NewsletterForm />
            <nav className="mt-8 flex flex-wrap justify-center gap-4"><Link href="/about">Tentang Kami</Link><Link href="/contact">Kontak</Link><Link href="/faq">FAQ</Link><Link href="/compare">Bandingkan</Link><Link href="/privacy">Kebijakan Privasi</Link><Link href="/terms">Syarat &amp; Ketentuan</Link></nav>
            <p className="mt-6">&copy; {new Date().getFullYear()} BLACK LOVE. Semua hak dilindungi.</p></footer><WhatsAppButton /><ChatWidget />
        </ThemeProvider>
      </body>
    </html>
  );
}
