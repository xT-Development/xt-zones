// Svelte compiler config: TypeScript in .svelte files goes through Vite's preprocessor.
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte'

export default {
  preprocess: vitePreprocess(),
}
