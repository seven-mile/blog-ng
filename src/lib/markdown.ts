import { defineHastPlugin } from "satteri"

/** Gives inline code the class that the Prism theme styles. */
export const prismMarkup = defineHastPlugin({
  name: "prism-markup",
  element: {
    filter: ["code"],
    visit(node, ctx) {
      if (!node.properties?.className) {
        ctx.setProperty(node, "className", ["language-text"])
      }
    },
  },
})
