import './globals.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Копилка — личные финансы',
  description: 'Личные финансы и счета в одном месте',
  icons: { icon: '/pfm/k-icon.svg', shortcut: '/pfm/k-icon.svg', apple: '/pfm/k-icon.svg' },
  manifest: '/pfm/manifest.webmanifest',
};
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ru"><body>{children}</body></html>;
}

