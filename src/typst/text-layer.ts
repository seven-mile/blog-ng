/**
 * The renderer puts each text run in its own `foreignObject`, so a drag that
 * leaves the glyphs loses the selection, and a copy breaks at every run.
 *
 * This replaces them with one invisible HTML layer in normal flow. Every line
 * is a box that reaches to its neighbours and to the page's edges, so there is
 * always text next to the pointer and the browser selects as in any article.
 * It uses no positioning, because Safari misplaces that in a `foreignObject`.
 */

interface Run {
  /** Still escaped, as the renderer wrote it. */
  html: string
  x: number
  y: number
  width: number
  height: number
  /** The source has a line or paragraph break before this run. */
  breakBefore: boolean
}

interface Link {
  href: string
  x: number
  y: number
  width: number
  height: number
  used: boolean
}

interface Line {
  runs: Run[]
  /** The first of the largest runs, whose height tells what is on the line. */
  main: Run
  left: number
  right: number
  top: number
  bottom: number
}

interface Matrix {
  x: number
  y: number
  sx: number
  sy: number
}

const newlineHint = "a"

/**
 * Browsers round lengths down to fractions of a pixel. Eighths survive that, so
 * the errors of a few hundred lines in a row do not add up.
 */
const snap = (value: number) => Math.round(value * 8) / 8

const num = (value: number) => String(Number(value.toFixed(3)))

const attr = (attributes: string, name: string) =>
  attributes.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1]

function apply(matrix: Matrix, transform = ""): Matrix {
  const result = { ...matrix }
  for (const [, kind, a, b] of transform.matchAll(
    /(translate|scale)\(([^,)]+)(?:,([^)]+))?\)/g,
  )) {
    if (kind === "translate") {
      result.x += Number(a) * result.sx
      result.y += Number(b ?? 0) * result.sy
    } else {
      result.sx *= Number(a)
      result.sy *= Number(b ?? a)
    }
  }
  return result
}

function box(matrix: Matrix, attributes: string) {
  const get = (name: string) => Number(attr(attributes, name) ?? 0)
  const width = get("width") * matrix.sx
  const height = get("height") * matrix.sy
  const x = matrix.x + get("x") * matrix.sx
  const y = matrix.y + get("y") * matrix.sy
  const left = snap(Math.min(x, x + width))
  const top = snap(Math.min(y, y + height))
  return {
    x: left,
    y: top,
    width: snap(Math.max(x, x + width)) - left,
    height: snap(Math.max(y, y + height)) - top,
  }
}

/** Reads the text runs and links, in reading order, with their boxes. */
function readRuns(svg: string) {
  const runs: Run[] = []
  const links: Link[] = []
  const stack: { matrix: Matrix; href?: string }[] = [
    { matrix: { x: 0, y: 0, sx: 1, sy: 1 } },
  ]
  let frame: ReturnType<typeof box> | undefined
  let breakBefore = false

  for (const [, close, tag, attributes, selfClose, text] of svg.matchAll(
    /<(\/?)([\w:]+)((?:\s[^<>]*?)?)(\/?)>([^<]*)/g,
  )) {
    if (close) {
      stack.pop()
      continue
    }
    const parent = stack.at(-1)!
    const matrix = apply(parent.matrix, attr(attributes, "transform"))
    const href = tag === "a" ? attr(attributes, "href") : parent.href
    const className = attr(attributes, "class")
    if (!selfClose) stack.push({ matrix, href })

    if (tag === "foreignObject") {
      frame = box(matrix, attributes)
    } else if (className === "tsel" && frame) {
      if (text) runs.push({ ...frame, html: text, breakBefore })
      breakBefore = false
    } else if (className === "typst-content-hint") {
      breakBefore ||= attr(attributes, "data-hint") === newlineHint
    } else if (className === "pseudo-link" && href) {
      links.push({ ...box(matrix, attributes), href, used: false })
    }
  }
  return { runs, links }
}

function toLines(runs: Run[]): Line[] {
  const lines: Line[] = []
  for (const run of runs) {
    const line = lines.at(-1)
    const right = run.x + run.width
    const bottom = run.y + run.height
    if (line) {
      const { main } = line
      const overlap =
        Math.min(main.y + main.height, bottom) - Math.max(main.y, run.y)
      // Limits below a sum belong to its line, though they do not overlap it.
      const isLimit =
        !run.breakBefore &&
        run.height < main.height * 0.8 &&
        run.y - line.bottom < run.height * 0.5 &&
        run.x > line.left &&
        right < line.right + run.height
      if (overlap > Math.min(main.height, run.height) * 0.25 || isLimit) {
        line.runs.push(run)
        if (run.height > main.height * 1.1) line.main = run
        line.left = Math.min(line.left, run.x)
        line.right = Math.max(line.right, right)
        line.top = Math.min(line.top, run.y)
        line.bottom = Math.max(line.bottom, bottom)
        continue
      }
    }
    lines.push({
      runs: [run],
      main: run,
      left: run.x,
      right,
      top: run.y,
      bottom,
    })
  }
  return lines
}

/**
 * How far, in pt, the boxes reach out of the page on each side, so that a drag
 * can start or end in the blank next to the text. The page clips the rest.
 */
const reach = 2000

/** How far, in pt, a line may reach into the one above and still be below it. */
const touching = 2

/** Where the box of a line ends and that of the line below it starts. */
const meet = (bottom: number, top: number) =>
  Math.min(snap((bottom + top) / 2), top)

const plain = (html: string) => html.replace(/&(?:#\w+|\w+);/g, "?")

/** Width in em that a monospace font gives a character, near enough. */
function naturalWidth(char: string) {
  const code = char.codePointAt(0)!
  const isMath = code >= 0x1d400 && code < 0x1d800
  return code < 0x2e80 || isMath ? 0.6 : 1
}

/** The page shows some gaps without a character. A copy needs one. */
function separator(gap: number, run: Run, previous?: Run) {
  if (!previous || /\s$/.test(previous.html) || /^\s/.test(run.html)) return ""
  // Cells of a table row, as a browser copies them, or a list item's marker.
  if (gap > run.height * 0.75) return "\t"
  return gap > run.height * 0.3 ? " " : ""
}

function renderRun(
  run: Run,
  previous: Run | undefined,
  { left, top, end }: { left: number; top: number; end: number },
  link?: Link,
) {
  const gap = run.x - (previous ? previous.x + previous.width : left)
  const chars = [...plain(run.html).replace(/[\ufe00-\ufe0f]/g, "")]
  const natural =
    chars.reduce((sum, c) => sum + naturalWidth(c), 0) * run.height
  // One character may come from any font. Give it room; the run's box cuts it.
  const spacing =
    chars.length === 1 ? run.height : (run.width - natural) / chars.length
  const style = [
    `width:${num(run.width)}px`,
    `font-size:${num(run.height)}px`,
    `letter-spacing:${num(spacing)}px`,
    // Fills the line's height, or the browser takes a point above or below the
    // text for the line's first run.
    `padding:${num(run.y - top)}px 0 ${num(Math.max(0, end - run.y - run.height))}px`,
    ...(gap ? [`margin-left:${num(gap)}px`] : []),
  ].join(";")
  const tag = link ? "a" : "span"
  const href = link ? ` href="${link.href}"` : ""
  return `${separator(gap, run, previous)}<${tag}${href} style="${style}">${run.html}</${tag}>`
}

function renderLayer(runs: Run[], links: Link[], pageWidth: number): string {
  const lines = toLines(runs)
  const pageRight = Math.max(...lines.map(line => line.right))
  const linkOf = (run: Run) => {
    const x = run.x + run.width / 2
    const y = run.y + run.height / 2
    const link = links.find(
      l => x > l.x && x < l.x + l.width && y > l.y && y < l.y + l.height,
    )
    if (link) link.used = true
    return link
  }

  let html = ""
  let close = ""
  // Bottom of everything so far, and of the last box in the flow.
  let bottom = 0
  let cursor = 0
  lines.forEach((line, i) => {
    const previous = lines[i - 1]
    const next = lines[i + 1]
    // Text that starts higher than what came before is in a further column.
    // Its box leaves the columns on its left alone.
    const below = line.top >= bottom - touching
    // Equations that are too wide start left of the page.
    const left = below ? Math.min(-reach, line.left) : line.left
    const top = !below ? line.top : previous ? meet(bottom, line.top) : 0
    bottom = Math.max(bottom, line.bottom)
    const end =
      next && next.top >= bottom - touching
        ? meet(bottom, next.top)
        : line.bottom

    // A new line without a break in the source continues the paragraph, if the
    // line before it is full and near.
    const wrapped =
      previous &&
      below &&
      !line.runs[0].breakBefore &&
      top === cursor &&
      line.top - previous.bottom < line.runs[0].height * 0.6 &&
      previous.right > pageRight - 2 * line.runs[0].height
    if (!wrapped) {
      const margin = top - cursor
      html += close
      // A copied `p` has empty lines around it. Table rows should not.
      const tag = line.runs[0].breakBefore ? "p" : "div"
      html += margin
        ? `<${tag} style="margin-top:${num(margin)}px">`
        : `<${tag}>`
      close = `</${tag}>`
    } else {
      // A wrapped line copies as one, so Latin words need their space back.
      const before = plain(previous.runs.at(-1)!.html)
      const after = plain(line.runs[0].html)
      if (/[!-~]$/.test(before) && /^[!-~]/.test(after)) html += " "
    }
    const style = [
      `width:${num(Math.max(pageWidth + reach, line.right) - left)}px`,
      `height:${num(end - top)}px`,
      ...(left === -reach ? [] : [`margin-left:${num(left + reach)}px`]),
    ].join(";")
    html += `<span class="typst-line" style="${style}">`
    line.runs.forEach((run, j) => {
      html += renderRun(run, line.runs[j - 1], { left, top, end }, linkOf(run))
    })
    html += "</span>"
    cursor = end
  })
  return html + close
}

export function buildTextLayer(svg: string): string {
  const [, width, height] =
    svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)?.map(Number) ?? []
  if (!width || !height) throw new Error("The Typst SVG has no viewBox")

  const { runs, links } = readRuns(svg)
  if (!runs.length) return svg
  const layer = renderLayer(runs, links, width)

  // Links without text, such as on an image, stay usable above the layer.
  const rest = links
    .filter(link => !link.used)
    .map(
      ({ href, x, y, width, height }) =>
        `<a href="${href}"><rect class="pseudo-link" x="${num(x)}" y="${num(y)}" width="${num(width)}" height="${num(height)}"/></a>`,
    )
    .join("")

  return svg
    .replace(
      /<g transform="scale\(16,-16\)">\s*<foreignObject[\s\S]*?<\/foreignObject>\s*<\/g>/g,
      "",
    )
    .replace(
      /<a [^>]*>\s*<rect class="pseudo-link"[^>]*?(?:\/>|><\/rect>)\s*<\/a>/g,
      "",
    )
    .replace(
      /<\/svg>\s*$/,
      `<foreignObject class="typst-text-layer" x="${-reach}" width="${width + 2 * reach}" height="${height}">${layer}</foreignObject>${rest}</svg>`,
    )
}
