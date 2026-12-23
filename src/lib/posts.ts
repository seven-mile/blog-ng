import { getCollection } from "astro:content"

/** Every post, Markdown and Typst alike, newest first. */
export async function getPosts() {
  const posts = [
    ...(await getCollection("markdown")),
    ...(await getCollection("typst")),
  ]
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())
}

export type Post = Awaited<ReturnType<typeof getPosts>>[number]

export const postUrl = (post: Post) => `/${post.id}/`

const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "2-digit",
  timeZone: "UTC",
})

export const formatDate = (date: Date) => dateFormat.format(date)
