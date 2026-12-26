import Alice from "./Alice.astro"

/**
 * Posts with a look of their own, by slug. A look is a component around the
 * post's text. It may restyle the whole page, as long as every rule starts from
 * a class that only its own post has.
 */
export const looks: Record<string, typeof Alice | undefined> = {
  "within-me-a-lunatic-sings": Alice,
}
