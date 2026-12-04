import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Wavely — Sörf okulları', template: '%s · Wavely' },
  description: 'Türkiye genelinde windsurf, kitesurf, wingfoil ve sörf okullarını bul, ders ve ekipman rezervasyonu yap.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <header className="site-header">
          <Link href="/" className="logo">Wavely</Link>
          <nav>
            <Link href="/panel">Okul paneli</Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
