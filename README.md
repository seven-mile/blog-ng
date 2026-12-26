# `blog-ng`

The source of [7li.moe](https://7li.moe), built with [Astro](https://astro.build) and [Typst](https://typst.app).

## Development

You need Node.js 22.23.4 or newer, and the Noto Serif CJK fonts for Typst posts.

```sh
npm install
npm run dev
```

`npm run build` writes the site to `dist`. A post that does not compile fails the build.

## Deployment

Every push to `main` is published to [7li.moe](https://7li.moe) on Cloudflare Pages. Response headers are in [`public/_headers`](public/_headers).

Each pull request from this repository is published to Cloudflare Pages at a `pr-<number>` address, linked from the pull request. Previews are public, but search engines are told not to index them.

Publishing to Cloudflare needs these under the repository's Actions settings:

- the variable `CLOUDFLARE_ACCOUNT_ID`
- the secret `CLOUDFLARE_API_TOKEN`, a token with the _Account / Cloudflare Pages / Edit_ permission

## Writing

Posts live in `content/blog`, as `<slug>.md`, `<slug>.typ` or `<slug>/index.{md,typ}`. Drafts can go in `content/drafts`, which Git ignores and the site does not publish.

A post can have a look of its own: write a component in `src/looks` and add it to the list in [`src/looks/index.ts`](src/looks/index.ts) under the post's slug.

## Typst backends

| Backend         | Typeset by           | Look                       | JavaScript  |
| --------------- | -------------------- | -------------------------- | ----------- |
| `svg` (default) | typst.ts, at build   | Typst's own, book-like     | none        |
| `dom`           | typst.ts, in browser | Same as `svg`              | WebAssembly |
| `html`          | Typst HTML export    | The site's Markdown styles | none        |

Choose a backend for one post, or change the default, in [`src/typst/config.ts`](src/typst/config.ts). To try one on every post:

```sh
TYPST_BACKEND=dom npm run dev
```

The `svg` backend typesets each post at several page widths, and CSS shows the one that fits the screen.
Its text is selectable through one invisible HTML layer per width, which `src/typst/text-layer.ts` builds.

## License

The code is under the [BSD Zero Clause License](LICENSE). It does not cover the posts and their images in `content/blog`.
