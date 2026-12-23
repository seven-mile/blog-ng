// Prelude for the `html` backend. Typst's HTML export drops elements that only
// make sense on a page, together with their content. Keep the content, and let
// Typst typeset what HTML cannot express.

#let shim(body) = {
  show math.equation.where(block: false): it => box(html.frame(it))
  show math.equation.where(block: true): it => html.elem(
    "div",
    attrs: (class: "typst-equation"),
    html.frame(it),
  )
  show grid: it => html.frame(it)
  show line: it => html.elem("hr")
  show align: it => it.body
  show columns: it => it.body
  show pad: it => it.body
  body
}
