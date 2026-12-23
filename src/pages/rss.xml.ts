import rss from "@astrojs/rss"

import { getPosts, postUrl } from "../lib/posts"
import { site } from "../site"

export async function GET() {
  const posts = await getPosts()
  return rss({
    title: "7mile RSS Feed",
    description: site.description,
    site: site.url,
    items: posts.map(post => {
      const url = new URL(postUrl(post), site.url).href
      return {
        title: post.data.title,
        description: post.data.description,
        pubDate: post.data.date,
        link: url,
        content: post.data.description,
        // Same ids as the old Gatsby feed, so readers do not see posts twice.
        customData: `<guid isPermaLink="false">${url}</guid>`,
      }
    }),
  })
}
