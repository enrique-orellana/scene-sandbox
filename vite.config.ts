import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  build: { minify: 'oxc', cssMinify: 'lightningcss' },
  server: { port: 5186, strictPort: true },
})
