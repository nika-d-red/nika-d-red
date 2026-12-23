// Draws every card from the live contribution calendar.
//
//   GitHub calendar ──► stats ──► a card per name ──► <out>/<name>[-narrow][-still].svg
//                                                      narrow for phones, still for reduced motion
//   links ────────────────────────────────────► <out>/link-<name>.svg
//
// Usage: GITHUB_TOKEN=... node cards/build.mjs <login> <out folder>

import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { drawActivity } from './activity.mjs'
import { drawHero } from './hero.mjs'
import { readCalendar } from './lib/calendar.mjs'
import { streaks } from './lib/stats.mjs'
import { drawLinks } from './links.mjs'
import { drawSnake } from './snake.mjs'
import { drawStreak } from './streak.mjs'
import { drawTools } from './tools.mjs'
import { drawYear } from './year.mjs'

const CARDS = {
  hero: drawHero,
  tools: drawTools,
  streak: drawStreak,
  year: drawYear,
  snake: drawSnake,
  activity: drawActivity,
}

const [login, out] = process.argv.slice(2)
if (!login || !out || !process.env.GITHUB_TOKEN) {
  throw new Error('Usage: GITHUB_TOKEN=... node cards/build.mjs <login> <out folder>')
}

const days = await readCalendar(login, process.env.GITHUB_TOKEN)
const data = { days, ...streaks(days) }
mkdirSync(out, { recursive: true })
for (const [name, draw] of Object.entries(CARDS)) {
  for (const size of ['wide', 'narrow']) {
    for (const live of [true, false]) {
      const file = `${name}${size === 'narrow' ? '-narrow' : ''}${live ? '' : '-still'}.svg`
      const svg = draw(data, { size, live })
      writeFileSync(join(out, file), svg)
      console.log(`${file.padEnd(28)} ${(svg.length / 1024).toFixed(1).padStart(6)} KB`)
    }
  }
}
for (const [name, svg] of Object.entries(drawLinks())) writeFileSync(join(out, `link-${name}.svg`), svg)
console.log(`streak ${data.current.length} days from ${data.current[0]?.date}, longest ${data.longest.length}`)
