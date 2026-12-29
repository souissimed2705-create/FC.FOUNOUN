import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => ({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        id: '/',
        name: 'دليل البداية – تعلّم دينك خطوة بخطوة',
        short_name: 'دليل البداية',
        description: 'تعلّم عملي مبسّط للفقه والشريعة على المذهب المالكي.',
        theme_color: '#16845B',
        background_color: '#F5FAF7',
        display: 'standalone',
        orientation: 'portrait',
        dir: 'rtl',
        lang: 'ar',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 40 * 1024 * 1024,
        // Keep the two large fiqh corpora out of the install/update precache.
        // The API loads these static files only when a learner submits a question.
        globIgnores: ['fiqh-library/search-index-*.json'],
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,mp3,ogg,webm,json}'],
      },
      devOptions: { enabled: true, type: 'module' },
    }),
  ],
  resolve: { alias: { '@': path.resolve(__dirname, '.') } },
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
}));
