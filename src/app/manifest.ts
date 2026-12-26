import type { MetadataRoute } from 'next';

/** What a phone or computer uses when someone saves the website to it. The store builds leave this file out. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Ma’aya',
    short_name: 'Ma’aya',
    start_url: '/',
    display: 'standalone',
    background_color: '#FEF9EF',
    theme_color: '#371144',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
