import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Com HashRouter, a base relativa ("./") funciona em qualquer caminho do GitHub Pages.
// Se quiser forçar um caminho absoluto, defina VITE_BASE_PATH (ex.: /meu-repo/).
export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
