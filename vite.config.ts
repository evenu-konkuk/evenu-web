import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // 개발 중에는 /api 요청을 dev 백엔드로 넘겨서 같은 출처(localhost)처럼 쓰고 세션 쿠키를 받음
    proxy: {
      '/api': { target: 'https://evenu-dev.duckdns.org', changeOrigin: true },
      '/oauth2': { target: 'https://evenu-dev.duckdns.org', changeOrigin: true },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
