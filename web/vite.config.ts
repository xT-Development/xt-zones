// Vite build config: compiles the zone banner and settings drawer into ../ui with relative asset paths for NUI.
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

export default defineConfig({
  plugins: [svelte()],
  base: './',
  publicDir: false,
  build: {
    outDir: '../ui',
    emptyOutDir: true,
  },
  server: {
    port: 5177,
    fs: {
      allow: ['..'],
    },
  },
})
