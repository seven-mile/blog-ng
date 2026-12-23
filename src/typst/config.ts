/**
 * How a Typst post becomes a web page.
 *
 * - `svg`:  typeset at build time, shipped as inline SVG. Looks exactly like
 *           Typst's own output and needs no JavaScript.
 * - `dom`:  ships Typst vector data and draws it in the browser with the
 *           typst.ts WebAssembly renderer.
 * - `html`: Typst's experimental HTML export. The text takes the site's style;
 *           equations stay typeset by Typst as inline SVG.
 */
export type TypstBackend = "svg" | "dom" | "html"

const defaultBackend: TypstBackend = "svg"

/** Per-post choice, by slug, e.g. `"vector-norm-equivalence": "html"`. */
const backends: Record<string, TypstBackend> = {}

/** Set `TYPST_BACKEND=dom` (or `html`, `svg`) to try one backend on all posts. */
const override = process.env.TYPST_BACKEND

export function backendFor(slug: string): TypstBackend {
  const backend = override || backends[slug] || defaultBackend
  if (backend !== "svg" && backend !== "dom" && backend !== "html") {
    throw new Error(`Unknown Typst backend "${backend}"`)
  }
  return backend
}

/** CSS pixels per Typst point. Maps the template's 16pt text onto the page. */
export const domScale = 1.17

/**
 * Page widths, in points, that the `svg` backend typesets each post at. CSS
 * shows the one that suits the column; 540pt fills the 632px column on desktop.
 * Narrow comes first in the page, so phones can paint before the rest arrives.
 * Keep in sync with the container queries in `src/styles/typst.css`.
 */
export const svgWidths = [300, 380, 540]
