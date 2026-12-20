import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SuqSmart — Offline-First Ethiopian Retail POS',
    short_name: 'SuqSmart',
    description: 'Offline-first POS, Credit / Loan ledger, and Telebirr/CBE verifier for Ethiopian retail shops.',
    start_url: '/',
    id: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#090d16',
    theme_color: '#047857',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
