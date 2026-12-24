import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  server: { port: 5190 },
  preview: { port: 5190 },
  build: { chunkSizeWarningLimit: 2000 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      base: './',
      scope: './',
      manifest: {
        name: '泡泡怪獸島', short_name: '泡泡怪獸島', lang: 'zh-Hant-TW',
        start_url: './', scope: './', display: 'standalone', orientation: 'any',
        background_color: '#bfe3f2', theme_color: '#bfe3f2',
        icons: [
          { src: './icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webp,mp3,m4a,glb}'], maximumFileSizeToCacheInBytes: 5_000_000, navigateFallback: 'index.html' },
    }),
  ],
});
