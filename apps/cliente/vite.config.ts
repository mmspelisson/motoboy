import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  // Porta da API em dev (mesma variável PORT do .env da raiz).
  const env = loadEnv(mode, '../..', '');
  const api = `http://127.0.0.1:${env.PORT || 3340}`;
  return {
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg'],
        manifest: {
          name: 'Entrega Express – Pedir motoboy',
          short_name: 'Entrega Express',
          description: 'Peça um motoboy, pague por Pix ou dinheiro e acompanhe a entrega.',
          lang: 'pt-BR',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#EEF0F3',
          theme_color: '#FFC21A',
          icons: [
            { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
            { src: 'icon-maskable.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
          ],
        },
        workbox: {
          navigateFallbackDenylist: [/^\/api\//, /^\/webhooks\//],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
              handler: 'StaleWhileRevalidate',
              options: { cacheName: 'fonts', expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 } },
            },
          ],
        },
      }),
    ],
    server: {
      port: 5180,
      strictPort: true,
      proxy: { '/api': api },
    },
    preview: { port: 4180, proxy: { '/api': api } },
  };
});
