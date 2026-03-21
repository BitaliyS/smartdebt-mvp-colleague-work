import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Proxy target: in Docker use API_PROXY_TARGET=http://backend:8000; locally default localhost
const apiProxyTarget = process.env.API_PROXY_TARGET || 'http://localhost:8000'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: apiProxyTarget,
        changeOrigin: true,
      },
    },
  },
})
