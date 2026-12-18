import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// Five pages, each its own HTML file (so every page has its own title and works on any static host).
const page = (p: string) => resolve(import.meta.dirname, p)

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      input: {
        home: page('index.html'),
        about: page('about/index.html'),
        services: page('services/index.html'),
        stories: page('stories/index.html'),
        contact: page('contact/index.html'),
      },
    },
  },
})
