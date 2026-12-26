import { glob as globFiles, readFile } from "node:fs/promises"
import path from "node:path"
import { defineCollection } from "astro:content"
import type { Loader } from "astro/loaders"
import { glob } from "astro/loaders"
import { z } from "astro/zod"

import { readMetadata, renderHtml, renderSvg } from "./typst/compiler.ts"
import { backendFor } from "./typst/config.ts"

const base = "content/blog"

const schema = z.object({
  title: z.string(),
  date: z.coerce.date(),
  description: z.string().optional(),
})

const typstLoader: Loader = {
  name: "typst",
  async load({ store, parseData, logger, watcher }) {
    const loadAll = async () => {
      store.clear()
      for await (const match of globFiles(`${base}/**/*.typ`)) {
        const file = match.split(path.sep).join("/")
        const id = file
          .slice(base.length + 1)
          .replace(/\.typ$/, "")
          .replace(/\/index$/, "")
        const backend = backendFor(id)
        const data = await parseData({ id, data: readMetadata(file) })
        const html =
          backend === "svg"
            ? await renderSvg(file)
            : backend === "html"
              ? renderHtml(file)
              : ""
        const body = await readFile(file, "utf8")
        store.set({ id, data, body, filePath: file, rendered: { html } })
        logger.info(`${id} (${backend})`)
      }
    }

    await loadAll()

    watcher?.on("change", async file => {
      if (!file.endsWith(".typ")) return
      // A failed compile should not take the dev server down.
      await loadAll().catch(error => logger.error(String(error)))
    })
  },
}

export const collections = {
  markdown: defineCollection({
    loader: glob({ base, pattern: "**/*.md" }),
    schema,
  }),
  typst: defineCollection({ loader: typstLoader, schema }),
}
