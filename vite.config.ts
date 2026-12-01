import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Librerías que cambian poco: en chunks propios, el navegador las mantiene
// en caché entre despliegues aunque cambie el código de la app.
const VENDOR_CHUNKS: Record<string, string[]> = {
  'vendor-react': ['react', 'react-dom', 'react-router', 'react-router-dom', 'scheduler'],
  'vendor-query': ['@tanstack'],
}

// https://vite.dev/config/
// En desarrollo (npm run dev) la API corre aparte en el puerto 3001: Vite le pasa
// estas rutas, así la página usa siempre el mismo dominio, igual que en el servidor.
const API = process.env.API_URL ?? 'http://localhost:3001'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    proxy: {
      '/api': API,
      '/uploads': API,
      '/realtime': { target: API.replace(/^http/, 'ws'), ws: true },
    },
  },
  // En producción se eliminan console.log/info/debug (hay ~30 de depuración);
  // console.warn y console.error se conservan para diagnosticar fallas.
  esbuild: mode === 'production' ? { pure: ['console.log', 'console.info', 'console.debug'], drop: ['debugger'] } : {},
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          const pkg = id.split('node_modules/').pop()!
          for (const [chunk, prefixes] of Object.entries(VENDOR_CHUNKS)) {
            if (prefixes.some((p) => pkg === p || pkg.startsWith(`${p}/`))) return chunk
          }
        },
      },
    },
  },
}))
