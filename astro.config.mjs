// @ts-check

import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

import svelte from "@astrojs/svelte";

import tailwindcss from "@tailwindcss/vite";

// https://astro.build/config
export default defineConfig({
  site: "https://example.com",
  integrations: [mdx(), sitemap(), svelte()],
  // Astro 5.4+ native option; vite.preview.allowedHosts is NOT used by astro preview (see withastro/astro#13060)
  server: {
    allowedHosts: true,
  },

  vite: {
    plugins: [tailwindcss()],
  },
});
