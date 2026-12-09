import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwind from '@tailwindcss/vite'

const target = 'http://127.0.0.1:8000'
export default defineConfig({
  plugins: [vue(), tailwind()],
  server: {
    proxy: {
      '/api': { target, changeOrigin: true, rewrite: path => path.replace(/^\/api/, '') },
      '/media': target,
    },
  },
})
