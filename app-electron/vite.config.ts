import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { join } from 'path'

export default defineConfig({
  plugins: [react()],
  root: '.',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: join(__dirname, 'index.html')
      }
    }
  },
  resolve: {
    alias: {
      '@': join(__dirname, 'src'),
      '@shared': join(__dirname, '../shared')
    }
  },
  server: {
    port: 3000,
    host: 'localhost',
    strictPort: true
  },
  optimizeDeps: {
    include: ['react', 'react-dom', '@monaco-editor/react', 'monaco-editor']
  },
  define: {
    global: 'globalThis'
  }
})