import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// GitHub Pages serves the app from /<repository>/. The deploy workflow passes
// that path in BASE_PATH, without a trailing slash.
const base = `${(process.env.BASE_PATH ?? '').replace(/\/+$/, '')}/`;

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      // A new version waits until every open copy of the app is closed, so an
      // update can never interrupt a round.
      registerType: 'prompt',
      injectRegister: 'script',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Azul Scorer',
        short_name: 'Azul Scorer',
        description: 'Score a game of Azul from photos of the boards.',
        display: 'standalone',
        background_color: '#f6f3ec',
        theme_color: '#1f4e79',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['src/**/*.test.{ts,tsx}'] },
});
