import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { tokensCss } from './scripts/tokensCss.ts';

/** `import 'virtual:enlune-tokens.css'` -> colour variables for light and dark from @enlune/core. */
function enluneTokens(): Plugin {
  const id = 'virtual:enlune-tokens.css';
  return {
    name: 'enlune-tokens',
    resolveId: (source) => (source === id ? `\0${id}` : undefined),
    load: (resolved) => (resolved === `\0${id}` ? tokensCss() : undefined),
  };
}

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    // Same origin as production: /api goes to the backend (pnpm dev:api in period-app-tracker).
    proxy: {
      '/api': {
        target: process.env.ENLUNE_API_PROXY ?? 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  plugins: [
    enluneTokens(),
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/*.svg', 'icons/*.png', 'theme-init.js', 'push-sw.js'],
      manifest: {
        id: '/',
        name: 'Enlune',
        short_name: 'Enlune',
        description: 'Care in every phase',
        lang: 'en',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        categories: ['health', 'lifestyle', 'medical'],
        shortcuts: [
          {
            name: 'Calendar',
            url: '/calendar',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
          {
            name: 'Doctor',
            url: '/doctor',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
        ],
        background_color: '#FFF9FA',
        theme_color: '#FFF9FA',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // App shell only. API responses carry health data and are never cached.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // The checkout (RevenueCat Web Billing, ~1 MB) loads from the network when Plus opens;
        // it needs the network anyway, so it is not stored on every device.
        globIgnores: ['**/Purchases.es-*.js'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        // Push and notification taps (public/push-sw.js).
        importScripts: ['/push-sw.js'],
        runtimeCaching: [],
      },
    }),
  ],
  // The checkout chunk is large but loads only when Enlune Plus opens.
  build: { target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 1100 },
});
