// The last year as a city. Every tower is one day, and a wave lifts the weeks one after another until it
// reaches today.
//
//         lid           u runs along the weeks and v along the days of one week.
//       /-----\         The light falls from above, so the two walls sit in shade.
//      |  |    |        A tower stands on 80 percent of its cell, which leaves the streets.
//     wall  wall

import { busiest, formatDate, formatNumber, lastWeeks, total } from './lib/stats.mjs'
import { heading, measure, text } from './lib/type.mjs'
import { blend, EMBER, GREY, panel, round, TEXT } from './lib/theme.mjs'

const FOOTPRINT = 0.8 // share of a cell
const FLOOR = 3 // px, the height of a day with one contribution
const WAVE = { cycle: 10, run: 5, lift: 9 } // seconds, seconds, px

const SIZES = {
  wide: {
    width: 846,
    height: 436,
    weeks: 53,
    u: [13.2, 3.3],
    v: [-7.8, 6.6],
    origin: [84, 176],
    reach: 126,
    title: { x: 28, y: 48 },
  },
  narrow: {
    width: 390,
    height: 376,
    weeks: 26,
    u: [11.3, 3.6],
    v: [-6.8, 5.9],
    origin: [78, 196],
    reach: 104,
    title: { x: 24, y: 46 },
  },
}

const STYLE = `
    @keyframes lift { 0%, 14%, 100% { transform: none } 5% { transform: translateY(-${WAVE.lift}px) } }
    .week { animation: lift ${WAVE.cycle}s cubic-bezier(.37, 0, .63, 1) infinite }
  `

function tower([x, y], { u, v }, height, color) {
  const corner = (along, across, lift) =>
    `${round(x + FOOTPRINT * (along * u[0] + across * v[0]), 1)} ${round(y + FOOTPRINT * (along * u[1] + across * v[1]) - lift, 1)}`
  const face = (fill, ...corners) => `<path fill="${fill}" d="M${corners.join('L')}z"/>`
  const lid = face(color, corner(0, 0, height), corner(1, 0, height), corner(1, 1, height), corner(0, 1, height))
  if (height === 0) return lid
  const front = face(
    blend(GREY[1000], color, 0.52),
    corner(0, 1, 0),
    corner(1, 1, 0),
    corner(1, 1, height),
    corner(0, 1, height),
  )
  const side = face(
    blend(GREY[1000], color, 0.3),
    corner(1, 0, 0),
    corner(1, 1, 0),
    corner(1, 1, height),
    corner(1, 0, height),
  )
  return front + side + lid
}

/** Names a month at the first week that holds its first day, and skips a name that would touch the next one. */
function monthMarks(weeks) {
  const marks = weeks.flatMap((week, i) => {
    const first = week.find((day) => day.date.endsWith('-01'))
    return first ? [{ week: i, name: formatDate(first.date, 'month') }] : []
  })
  return marks.filter((mark, i) => (marks[i + 1]?.week ?? weeks.length + 1) - mark.week > 2)
}

export function drawYear({ days }, { size, live }) {
  const layout = SIZES[size]
  const { u, v, origin, reach, title } = layout
  const weeks = lastWeeks(days, layout.weeks)
  const shown = weeks.flat()
  const peak = busiest(shown)
  const today = shown.at(-1)
  const at = (week, day) => [origin[0] + week * u[0] + day * v[0], origin[1] + week * u[1] + day * v[1]]
  const heightOf = (day) => (day.count === 0 ? 0 : FLOOR + reach * Math.sqrt(day.count / peak.count))

  // Weeks and days both run toward the viewer, so drawing in order hides what stands behind.
  const city = weeks.map((week, i) => {
    const towers = week.map((day, j) => {
      const share = Math.sqrt(day.count / peak.count)
      const grey = day.count === 0 ? GREY[900] : blend(GREY[600], GREY[50], share)
      return tower(at(i, j), layout, heightOf(day), day === today ? EMBER : grey)
    })
    const delay = round((i / weeks.length) * WAVE.run)
    return `<g${live ? ` class="week" style="animation-delay:${delay}s"` : ''}>${towers.join('')}</g>`
  })

  const months = monthMarks(weeks).map(({ week, name }) => {
    const [x, y] = at(week, 7)
    return text(name, { x, y: y + 17, size: 12.5, fill: TEXT.muted, anchor: 'middle' })
  })
  const peakWeek = weeks.findIndex((week) => week.includes(peak))
  const [px, py] = at(peakWeek + FOOTPRINT / 2, weeks[peakWeek].indexOf(peak) + FOOTPRINT / 2)
  const tip = py - heightOf(peak)
  const peakName = `${formatNumber(peak.count)} on ${formatDate(peak.date, 'day')}`
  const room = title.x + measure(peakName, 13.5, 600) / 2
  const nameX = Math.min(Math.max(px, room), layout.width - room)
  const lead = `${formatNumber(total(shown))} contributions, one tower a day`
  return panel({
    ...layout,
    label: lead,
    dots: true,
    style: live ? STYLE : '',
    body: `${heading(size === 'wide' ? 'My last year' : 'My last six months', `${lead}.`, title)}
    ${city.join('\n    ')}
    ${months.join('')}
    <path stroke="${GREY[500]}" d="M${round(px)} ${round(tip - 5)}V${round(tip - 23)}"/>
    ${text(peakName, { x: nameX, y: tip - 30, size: 13.5, weight: 600, anchor: 'middle' })}`,
  })
}
