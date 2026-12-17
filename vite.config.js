import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '', // relative asset paths -- required for embedding this build on other sites
  plugins: [svelte()],
})
