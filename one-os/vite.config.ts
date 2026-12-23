import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { readFileSync } from 'node:fs'
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [react()],
  server: { port: 5190 },
  build: {
    target: 'es2022',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        // Libraries in their own long-cached files; app code changes don't re-download them.
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('@phosphor-icons')) return 'icons'
          if (/[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return 'react'
          if (id.includes('@supabase')) return 'supabase'
          if (id.includes('@capacitor')) return 'native'
        },
      },
    },
  },
})
