const msPerDay = 24 * 60 * 60 * 1000

const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
})

export const formatDate = (date: Date) => dateFormat.format(date)

/** `2024-12-22`. Posts have dates in UTC, so everything here counts in UTC. */
export const formatDay = (date: Date) => date.toISOString().slice(0, 10)

export const dayAfter = (date: Date, days: number) =>
  new Date(date.valueOf() + days * msPerDay)

/** Whole calendar days between two dates, whatever the time of day. */
export const countDays = (from: Date, to: Date) =>
  (Date.parse(formatDay(to)) - Date.parse(formatDay(from))) / msPerDay

/** The date on the reader's calendar, as the UTC day of the same name. */
export function today() {
  const now = new Date()
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
}

/** What to draw between two posts: a width in pixels per week, 4 per day. */
export function quietDays(from: Date, to: Date, live: boolean) {
  const days = Math.max(0, countDays(to, from))
  return {
    weeks: Array.from(
      { length: Math.ceil(days / 7) },
      (_, week) => Math.min(7, days - week * 7) * 4,
    ),
    label:
      (days === 1 ? "1 day" : `${days} days`) + (live ? ", and counting" : ""),
  }
}
