import { buildTextLayer } from "./text-layer"

interface Layout {
  width: number
  svg: string
}

/**
 * Turns the renderer's standalone SVGs, one per page width, into one HTML
 * fragment. The layouts share their glyphs and images, so each extra width
 * costs little. CSS container queries pick the layout to show.
 */
export function mergeLayouts(layouts: Layout[]): string {
  const glyphs = new Map<string, string>()
  const images = new Map<string, { id: string; tag: string }>()

  const bodies = layouts.map(({ width, svg }) => {
    const targets = new Map<string, string>()
    const markup = svg
      // The script handles jumps and text selection; anchors and CSS do here.
      .replace(/<script[\s\S]*?<\/script>/g, "")
      .replace(/<style[\s\S]*?<\/style>/g, "")
      .replace(/<defs class="glyph">([\s\S]*?)<\/defs>/, (_, defs: string) => {
        for (const [tag, id] of defs.matchAll(
          /<(?:path|g|image|symbol) id="([^"]+)"[\s\S]*?(?=<(?:path|g|image|symbol) id="|$)/g,
        )) {
          glyphs.set(id, tag)
        }
        return ""
      })
      .replace(
        /<image class="typst-image" width="([\d.]+)" height="([\d.]+)" xlink:href="([^"]+)"([^>]*?)(?:\/>|><\/image>)/g,
        (_, w: string, h: string, href: string, rest: string) => {
          let image = images.get(href)
          if (!image) {
            const id = `typst-image-${images.size}`
            const tag = `<image id="${id}" width="1" height="1" href="${href}"${rest.replace(/ preserveAspectRatio="[^"]*"/, "")} preserveAspectRatio="none"/>`
            image = { id, tag }
            images.set(href, image)
          }
          return `<use href="#${image.id}" transform="scale(${w},${h})"/>`
        },
      )
      .replace(
        /xlink:href="#" onclick="handleTypstLocation\(this, \d+, ([\d.]+), ([\d.]+)\); return false"/g,
        (_, x: string, y: string) => {
          const id = `typst-${width}-${Math.round(Number(x))}-${Math.round(Number(y))}`
          targets.set(
            id,
            `<rect id="${id}" x="${x}" y="${y}" width="1" height="1"/>`,
          )
          return `href="#${id}"`
        },
      )
      .replaceAll("xlink:href=", "href=")
      .replaceAll(' y="0" href="#', ' href="#')
      // The HTML parser knows no namespaces inside inline SVG.
      .replace(/<(\/?)h5:/g, "<$1")
      .replace(/ xmlns(?::\w+)?="[^"]*"/g, "")
      .replace(/<svg style="[^"]*"/, "<svg")
    const body = buildTextLayer(markup)
      .replace(/ data-(?:tid|hint)="[^"]*"/g, "")
      .replace(/<\/svg>\s*$/, `${[...targets.values()].join("")}</svg>`)
    return `<div class="typst-layout" data-width="${width}">${body}</div>`
  })

  // The renderer names glyphs by hash. Short names make the page much smaller.
  const names = new Map([...glyphs.keys()].map((id, i) => [id, `g${i}`]))
  const rename = (markup: string) =>
    markup.replace(/(id="|href="#)([^"]+)"/g, (match, attribute, id) =>
      names.has(id) ? `${attribute}${names.get(id)}"` : match,
    )

  const defs = (tags: string[]) =>
    `<svg class="typst-shared" width="0" height="0" aria-hidden="true"><defs>${tags.join("")}</defs></svg>`

  // Images can be large, so they come last and do not hold up the text.
  return rename(
    `<div class="typst-svg">` +
      defs([...glyphs.values()]) +
      bodies.join("") +
      defs([...images.values()].map(image => image.tag)) +
      `</div>`,
  )
}
