import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SuqSmart — Offline-First Ethiopian POS',
    short_name: 'SuqSmart',
    description: 'Offline-first POS, Dubie/Bidr credit ledger, and Telebirr/CBE verifier for Ethiopian retail shops.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0f172a',
    theme_color: '#047857',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
