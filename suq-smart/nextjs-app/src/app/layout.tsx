import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SuqSmart — Offline-First Ethiopian Retail POS',
  description: 'Offline-first POS, Dubie/Bidr credit ledger, and cryptographic RBAC for Ethiopian shops.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'SuqSmart',
  },
};

export const viewport: Viewport = {
  themeColor: '#047857',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
