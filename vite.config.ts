import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const devApiOrigin =
    loadEnv(mode, process.cwd(), 'VITE_DEV_API_ORIGIN').VITE_DEV_API_ORIGIN || 'http://localhost:8080'

  return {
    plugins: [
      react(),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      proxy: {
        '/api/v1': {
          target: devApiOrigin,
          changeOrigin: true,
        },
        '/media': {
          target: devApiOrigin,
          changeOrigin: true,
        },
      },
    },
  }
})
