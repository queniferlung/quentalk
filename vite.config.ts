import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Published at the root of the custom domain quenifer.com (see public/CNAME)
  base: '/',
  plugins: [react(), tailwindcss()],
  build: {
    // One HTML file per page, so quenifer.com/brands is a real page on GitHub Pages
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        brands: resolve(import.meta.dirname, 'brands/index.html'),
      },
    },
  },
})
