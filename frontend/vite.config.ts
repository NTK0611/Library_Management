import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiBaseUrl = env.VITE_API_URL || 'http://localhost:3000/api/v1'

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/uploads': {
          target: new URL(apiBaseUrl).origin,
          changeOrigin: true,
        },
      },
    },
  }
})
