import { buildVersion } from './build-version.ts'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  build: { rolldownOptions: { output: { codeSplitting: { groups: [
    { name: 'math', test: /node_modules[\\/]katex/ },
  ] } } } },
  plugins: [
    react(), buildVersion(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icon-192.png', 'icon-512.png'],
      manifest: {
        name: '일반기계기사 학습', short_name: '기계기사 학습', lang: 'ko',
        display: 'standalone', start_url: '/', theme_color: '#f6f8f7', background_color: '#f6f8f7',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: { clientsClaim: true, cleanupOutdatedCaches: true, navigateFallbackDenylist: [/^\/version\.json$/], globPatterns: ['**/*.{html,js,css,woff2,png,webmanifest}'] },
    }),
  ],
})
