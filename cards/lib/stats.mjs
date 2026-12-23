// Pure reads over contribution days. A day is { date: "2026-04-18", count: 822 }, and days run oldest first.

const formats = {
  day: { month: 'long', day: 'numeric' },
  short: { month: 'short', day: 'numeric' },
  month: { month: 'short' },
  full: { month: 'long', day: 'numeric', year: 'numeric' },
}

export const formatDate = (date, format) =>
  new Intl.DateTimeFormat('en-US', { ...formats[format], timeZone: 'UTC' }).format(new Date(date))

export const formatNumber = (value) => new Intl.NumberFormat('en-US').format(value)

export const total = (days) => days.reduce((sum, day) => sum + day.count, 0)

export const busiest = (days) => days.reduce((best, day) => (day.count > best.count ? day : best))

/** Splits the days into runs with no empty day, then names the current run and the longest one. */
export function streaks(days) {
  const runs = [[]]
  for (const day of days) {
    if (day.count > 0) runs.at(-1).push(day)
    else if (runs.at(-1).length > 0) runs.push([])
  }
  // The last day is still going, so an empty one leaves yesterday's run alive.
  const waiting = days.at(-1)?.count === 0 && days.at(-2)?.count > 0
  const current = waiting ? runs.at(-2) : runs.at(-1)
  const longest = runs.reduce((best, run) => (run.length >= best.length ? run : best))
  return { current, longest }
}

/** The last `count` weeks, each from Sunday. The current week stops at the last day. */
export function lastWeeks(days, count) {
  const daysThisWeek = new Date(days.at(-1).date).getUTCDay() + 1
  const start = days.length - daysThisWeek - (count - 1) * 7
  return Array.from({ length: count }, (_, week) => days.slice(start + week * 7, start + week * 7 + 7))
}

/** Gives a count a level from 0 to 4 by the quartiles of the active days, because one huge day flattens a linear scale. */
export function levelScale(days) {
  const active = days
    .map((day) => day.count)
    .filter((count) => count > 0)
    .sort((a, b) => a - b)
  const quartiles = [0.25, 0.5, 0.75].map((share) => active[Math.floor(share * active.length)])
  return (count) => (count === 0 ? 0 : 1 + quartiles.filter((quartile) => count >= quartile).length)
}
