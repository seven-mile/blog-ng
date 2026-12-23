# `blog-ng`

The source of [7li.moe](https://7li.moe), built with [Astro](https://astro.build) and [Typst](https://typst.app).

## Development

You need Node.js 22.23.4 or newer, and the Noto Serif CJK fonts for Typst posts.

```sh
git submodule update --init
npm install
npm run dev
```

`npm run build` writes the site to `dist`. A post that does not compile fails the build.

## Writing

Posts live in the `content` submodule, as `blog/<slug>.md`, `blog/<slug>.typ` or `blog/<slug>/index.{md,typ}`.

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
