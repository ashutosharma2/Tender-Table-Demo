import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // GitHub Pages serves a project site from /<repo>/, so the Pages workflow sets
  // BASE_PATH. Everywhere else the app is served from the root.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss()],
})
