// Reads every contribution day of a GitHub user.

const ENDPOINT = 'https://api.github.com/graphql'

async function query(token, body) {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    // The public profile counts in UTC, so the cards read the same days that a visitor sees.
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'time-zone': 'Etc/UTC' },
    body: JSON.stringify(body),
  })
  const { data, errors, message } = await response.json()
  if (!response.ok || errors) throw new Error(`GitHub refused the calendar: ${errors?.[0].message ?? message}`)
  return data
}

/** Returns the days from the year the account opened until today, oldest first. */
export async function readCalendar(login, token) {
  const opened = await query(token, {
    query: 'query ($login: String!) { user(login: $login) { createdAt } }',
    variables: { login },
  })
  const firstYear = new Date(opened.user.createdAt).getUTCFullYear()
  const thisYear = new Date().getUTCFullYear()
  const years = Array.from({ length: thisYear - firstYear + 1 }, (_, i) => firstYear + i)
  // GitHub answers for one year at most, so each year is its own field in one request.
  const fields = years.map(
    (year) => `y${year}: contributionsCollection(from: "${year}-01-01T00:00:00Z", to: "${year}-12-31T23:59:59Z") {
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }`,
  )
  const { user } = await query(token, {
    query: `query ($login: String!) { user(login: $login) { ${fields.join('\n')} } }`,
    variables: { login },
  })
  const today = new Date().toISOString().slice(0, 10)
  const byDate = new Map()
  for (const year of years) {
    for (const week of user[`y${year}`].contributionCalendar.weeks) {
      for (const day of week.contributionDays) {
        if (day.date.startsWith(String(year)) && day.date <= today) byDate.set(day.date, day.contributionCount)
      }
    }
  }
  return [...byDate].map(([date, count]) => ({ date, count }))
}
