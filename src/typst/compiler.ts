import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import {
  DynLayoutCompiler,
  NodeCompiler,
} from "@myriaddreamin/typst-ts-node-compiler"
import {
  createTypstRenderer,
  type TypstRenderer,
} from "@myriaddreamin/typst.ts"

import { svgWidths } from "./config.ts"
import { mergeLayouts } from "./svg.ts"

const workspace = process.cwd()
const compiler = NodeCompiler.create({ workspace })

export function readMetadata(file: string) {
  const result = compiler.compile({ mainFilePath: file })
  if (result.hasError() || !result.result) {
    result.printErrors()
    throw new Error(`Typst could not compile ${file}`)
  }
  const { title, date, authors } = result.result
  return {
    title,
    // Nanoseconds since the epoch.
    date: date === null ? undefined : new Date(date / 1e6),
    // The template keeps the description in the document's `author` field.
    description: authors?.[0],
  }
}

/** Typst vector data holding one layout per width, or typst.ts's default set. */
export function compileVector(file: string, widths?: number[]): Uint8Array {
  const layouts = DynLayoutCompiler.fromBoxed(
    NodeCompiler.create({ workspace }).intoBoxed(),
  )
  if (widths) layouts.setLayoutWidths(widths)
  return layouts.vector({ mainFilePath: file })
}

let renderer: Promise<TypstRenderer> | undefined

function getRenderer() {
  renderer ??= (async () => {
    const wasm = createRequire(import.meta.url).resolve(
      "@myriaddreamin/typst-ts-renderer/pkg/typst_ts_renderer_bg.wasm",
    )
    const instance = createTypstRenderer()
    await instance.init({ getModule: () => readFileSync(wasm) })
    return instance
  })()
  return renderer
}

export async function renderSvg(file: string): Promise<string> {
  const renderer = await getRenderer()
  const layouts = []
  for (const width of svgWidths) {
    const svg = await renderer.runWithSession(
      { format: "vector", artifactContent: compileVector(file, [width]) },
      renderSession => renderer.renderSvg({ renderSession }),
    )
    layouts.push({ width, svg })
  }
  return mergeLayouts(layouts)
}

export function renderHtml(file: string): string {
  const output = compiler.tryHtml({
    mainFileContent: [
      `#import "/src/typst/html-shim.typ": shim`,
      `#show: shim`,
      `#include "/${file}"`,
    ].join("\n"),
  })
  if (output.hasError() || !output.result) {
    output.printErrors()
    throw new Error(`Typst could not export ${file} to HTML`)
  }
  const warnings = output.takeWarnings()
  const lost = (warnings?.shortDiagnostics ?? [])
    .map(warning => String(warning.message))
    .filter(message => /^(?!page|h |v ).* was ignored during/.test(message))
  if (lost.length) {
    throw new Error(
      `Typst's HTML export would drop content from ${file}: ` +
        `${[...new Set(lost)].join("; ")}. Use the "svg" backend instead.`,
    )
  }
  return `<div class="typst-html">${output.result.body()}</div>`
}
