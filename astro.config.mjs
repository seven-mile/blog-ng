import { satteri } from "@astrojs/markdown-satteri"
import { defineConfig } from "astro/config"

import { site } from "./src/site.ts"
import { prismMarkup } from "./src/lib/markdown.ts"

export default defineConfig({
  site: site.url,
  trailingSlash: "always",
  // Fetch linked pages once they are on screen, so that a click only has to draw
  // them. Astro skips this on slow connections and in data saver mode.
  prefetch: { prefetchAll: true, defaultStrategy: "viewport" },
  markdown: {
    syntaxHighlight: "prism",
    processor: satteri({
      features: { smartPunctuation: false },
      hastPlugins: [prismMarkup],
    }),
  },
  vite: {
    // Native addon: it has to be loaded by Node, not bundled by Vite.
    ssr: { external: ["@myriaddreamin/typst-ts-node-compiler"] },
    optimizeDeps: { exclude: ["@myriaddreamin/typst-ts-renderer"] },
  },
})
