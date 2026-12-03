import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages alt dizininde yayınlanır. Dikkat: vite base yolu, repo adı
// ile aynı olmalıdır (bkz. README "Yayın" bölümü).
const base = '/travel-assistant/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Tatil Rota Planlayıcı',
        short_name: 'RotaPlan',
        description: 'Ücretsiz, anahtar gerektirmeyen seyahat rota planlayıcı',
        lang: 'tr',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#2e7d32',
        background_color: '#ffffff',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // Nominatim yanıtları önbelleklenmez: hız sınırı politikası gereği
        // istekler her zaman canlı gider; arama önbelleği uygulamanın kendi
        // localStorage katmanında yapılır.
        runtimeCaching: [],
      },
    }),
  ],
})
