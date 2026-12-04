import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const sourceDirectory = fileURLToPath(new URL('./src', import.meta.url))
const componentsDirectory = fileURLToPath(new URL('./components', import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@\/components(?=\/|$)/, replacement: componentsDirectory },
      { find: '@', replacement: sourceDirectory },
    ],
  },
  server: {
    proxy: {
      '/api': {
        target: process.env.ECOMMERCE_API_PROXY_TARGET ?? 'http://127.0.0.1:5001',
        changeOrigin: true,
        configure(proxy) {
          proxy.on('proxyReq', (proxyRequest) => {
            proxyRequest.setHeader(
              'X-Api-Key',
              process.env.ECOMMERCE_API_KEY ?? 'demo-api-key-12345',
            )
          })
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
