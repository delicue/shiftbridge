/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const productionCsp =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"

export default defineConfig({
  plugins: [
    vue(),
    {
      name: 'shiftbridge-production-csp',
      transformIndexHtml(html, ctx) {
        if (ctx.server) return html
        return html.replace(
          '<meta name="referrer"',
          `<meta http-equiv="Content-Security-Policy" content="${productionCsp}" />\n    <meta name="referrer"`,
        )
      },
    },
  ],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8000',
      '/sanctum': 'http://127.0.0.1:8000',
      '/up': 'http://127.0.0.1:8000',
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
