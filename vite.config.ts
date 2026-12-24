import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { storage } from './server/storage.ts'

export default defineConfig({
  plugins: [
    vue(),
    {
      name: 'scene-storage',
      configureServer(server) {
        server.middlewares.use(storage(loadEnv(server.config.mode, server.config.envDir, 'S3_')))
      },
      configurePreviewServer(server) {
        server.middlewares.use(storage(loadEnv(server.config.mode, server.config.envDir, 'S3_')))
      },
    },
  ],
  build: { minify: 'oxc', cssMinify: 'lightningcss' },
  server: { host: '127.0.0.1', port: 5186, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
})
