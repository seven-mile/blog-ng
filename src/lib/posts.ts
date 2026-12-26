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

/** Most of a post is code and formulas, so a tenth of Chinese is a Chinese post. */
export function postLang(post: Post) {
  const text = (post.body ?? "").replace(/```[\s\S]*?```/g, "")
  const chinese = text.match(/\p{Script=Han}/gu)?.length ?? 0
  return chinese > text.length / 10 ? "zh-Hans" : "en"
}

export const postUrl = (post: Post) => `/${post.id}/`

const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "2-digit",
  timeZone: "UTC",
})

export const formatDate = (date: Date) => dateFormat.format(date)
