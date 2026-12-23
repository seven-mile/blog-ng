import { getImage } from "astro:assets"

import favicon from "../assets/favicon.png"
import { site } from "../site"

export async function GET() {
  const icons = await Promise.all(
    [48, 72, 96, 144, 192, 256, 384, 512].map(async size => {
      const icon = await getImage({ src: favicon, width: size, format: "png" })
      return { src: icon.src, sizes: `${size}x${size}`, type: "image/png" }
    }),
  )
  return Response.json({
    name: site.title,
    short_name: site.title,
    start_url: "/",
    background_color: "#ffffff",
    display: "minimal-ui",
    icons,
  })
}
