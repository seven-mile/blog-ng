import { getCollection } from "astro:content"
import type { APIRoute, GetStaticPaths } from "astro"

import { compileVector } from "../../typst/compiler"
import { backendFor } from "../../typst/config"

export const getStaticPaths = (async () => {
  const posts = await getCollection("typst")
  return posts
    .filter(post => backendFor(post.id) === "dom")
    .map(post => ({
      params: { slug: post.id },
      props: { file: post.filePath },
    }))
}) satisfies GetStaticPaths

export const GET: APIRoute = ({ props }) =>
  new Response(Uint8Array.from(compileVector(props.file)), {
    headers: { "Content-Type": "application/octet-stream" },
  })
