import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

/** App background (beige). */
const BACKGROUND = '#F5EFE6'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // New versions install in the background and apply on the next launch.
      registerType: 'autoUpdate',
      // Icons, favicon and iOS splash screens generated from pwa-assets.config.ts.
      pwaAssets: { config: true, overrideManifestIcons: true },
      manifest: {
        name: 'DayCheck',
        short_name: 'DayCheck',
        description: 'Organize sua rotina diária em Manhã, Tarde e Noite.',
        lang: 'pt-BR',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: BACKGROUND,
        theme_color: BACKGROUND,
      },
      workbox: {
        // Precache the app shell so it works offline.
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
        // iOS keeps its own copy of splash screens; no need to precache ~30 images.
        globIgnores: ['**/apple-splash-*'],
        navigateFallback: 'index.html',
        // The API is always network-only (never the cached app shell).
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        // Push notification handlers (public/push-sw.js).
        importScripts: ['push-sw.js'],
      },
    }),
  ],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'api/**/*.test.ts'],
  },
})
