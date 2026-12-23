import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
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
