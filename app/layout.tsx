import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Копилка — личные финансы', description: 'Ваши финансы под контролем' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="ru"><body>{children}</body></html>; }
