import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

// Eight pages, each its own HTML file (so every page has its own title and works on any static host).
const page = (p: string) => resolve(import.meta.dirname, p)

// Every page sets its text in the same three faces (Cormorant roman and italic, Manrope; latin).
// The stylesheet only names them, so without a preload the browser first lays the page out in a
// fallback font, then shapes all of the text again (and moves it) as each face arrives.
const preloadFonts = (): Plugin => {
  let base = '/'
  return {
    name: 'preload-fonts',
    apply: 'build',
    configResolved: (c) => void (base = c.base),
    transformIndexHtml: {
      order: 'post',
      handler: (_html, ctx) =>
        Object.keys(ctx.bundle ?? {})
          .filter((f) => /\/(cormorant-garamond-latin-wght-(normal|italic)|manrope-latin-wght-normal)-[\w-]+\.woff2$/.test(f))
          .map((f) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: base + f, crossorigin: true }, injectTo: 'head-prepend' as const })),
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), preloadFonts()],
  build: {
    rolldownOptions: {
      input: {
        home: page('index.html'),
        about: page('about/index.html'),
        services: page('services/index.html'),
        stories: page('stories/index.html'),
        contact: page('contact/index.html'),
        tools: page('tools/index.html'),
        toolCycle: page('tools/cycle/index.html'),
        toolPregnancy: page('tools/pregnancy/index.html'),
      },
    },
  },
})
