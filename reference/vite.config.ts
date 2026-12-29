import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  server: { fs: { allow: ['..'] } },
  build: { modulePreload: false, chunkSizeWarningLimit: 850 },
})
