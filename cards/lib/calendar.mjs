// Reads every contribution day from the calendar on a public GitHub profile. GitHub's API counts fewer
// contributions than the profile shows, and the cards sit on that same profile, so they read the calendar that a
// visitor sees. Its days are UTC days.

const pageOf = (login, year) => `https://github.com/users/${login}/contributions?from=${year}-01-01&to=${year}-12-31`

/** Reads one calendar page, oldest day first. Each day is a cell with a date, and a tooltip holds its count. */
export function parseCalendar(html) {
  const cells = html.matchAll(/data-date="([\d-]+)"[^>]*\sid="([^"]+)"/g)
  const dates = new Map([...cells].map(([, date, id]) => [id, date]))
  const tooltips = html.matchAll(/<tool-tip[^>]*\sfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contribution/g)
  return [...tooltips]
    .filter(([, id]) => dates.has(id))
    .map(([, id, count]) => ({ date: dates.get(id), count: count === 'No' ? 0 : Number(count.replaceAll(',', '')) }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

/** Returns the days from the first of January of a year until today. */
export async function readCalendar(login, firstYear) {
  const today = new Date().toISOString().slice(0, 10)
  const years = Array.from({ length: Number(today.slice(0, 4)) - firstYear + 1 }, (_, i) => firstYear + i)
  const pages = await Promise.all(
    years.map(async (year) => {
      const response = await fetch(pageOf(login, year))
      if (!response.ok) throw new Error(`GitHub answered ${response.status} for the calendar of ${year}`)
      const days = parseCalendar(await response.text())
      if (days.length < 365) throw new Error(`The calendar of ${year} held ${days.length} days, so its markup changed`)
      return days
    }),
  )
  return pages.flat().filter((day) => day.date <= today)
}
