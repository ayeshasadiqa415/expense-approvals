import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative asset paths let the build run from any folder, including GitHub Pages.
  base: './',
  plugins: [vue()],
  test: { environment: 'jsdom', globals: true },
})
