// The current streak as laps of a year. Every tick is one day, its length is that day's work, and a light runs
// from the first day to today while the count rolls over.

import { busiest, formatDate, formatNumber, total } from './lib/stats.mjs'
import { EM, glyph, heading, measure, text } from './lib/type.mjs'
import { EMBER, LIGHT, panel, round, SLATE, stops, TEXT } from './lib/theme.mjs'

const LAP = 365 // days
const RING = { inner: 108, shortest: 5, reach: 42 } // px
const CYCLE = { length: 10, run: 4, pulse: 2.5 } // seconds
const DAYS_PER_CHUNK = 5
const ROW = 45 // px
const LEGEND = 'One tick is one day, and one lap is one year.'

const SIZES = {
  wide: { width: 846, height: 380, center: { x: 204, y: 190 }, list: { left: 424, right: 802, top: 66 } },
  narrow: { width: 390, height: 684, center: { x: 195, y: 190 }, list: { left: 28, right: 362, top: 404 } },
}

const STYLE = `
    @keyframes light { 0% { opacity: .56 } 3% { opacity: 1 } 24%, 100% { opacity: .56 } }
    @keyframes pulse { from { transform: scale(1); opacity: .7 } to { transform: scale(5); opacity: 0 } }
    @keyframes roll {
      0% { transform: none; animation-timing-function: cubic-bezier(.16, 1, .3, 1) }
      24%, 100% { transform: var(--turn) }
    }
    .day { animation: light ${CYCLE.length}s linear infinite backwards }
    .halo {
      transform-box: fill-box; transform-origin: center;
      animation: pulse ${CYCLE.pulse}s cubic-bezier(.23, 1, .32, 1) infinite;
    }
    .wheel { animation: roll ${CYCLE.length}s infinite }
  `

/** A point on the ring. Slot 0 is the top, and one lap is one year. */
function onRing({ x, y }, radius, slot) {
  const angle = (slot / LAP) * 2 * Math.PI - Math.PI / 2
  return `${round(x + radius * Math.cos(angle))} ${round(y + radius * Math.sin(angle))}`
}

function ring(days, center, head, live) {
  const shown = days.slice(-LAP)
  const firstSlot = days.length - shown.length
  const peak = busiest(shown).count
  const reachOf = (day) => RING.inner + RING.shortest + RING.reach * Math.sqrt(day.count / peak)
  const tick = (day, i) => {
    const slot = (firstSlot + i) % LAP
    return `M${onRing(center, RING.inner, slot)}L${onRing(center, reachOf(day), slot)}`
  }
  const chunks = []
  for (let i = 0; i < shown.length - 1; i += DAYS_PER_CHUNK) {
    chunks.push(
      shown
        .slice(i, Math.min(i + DAYS_PER_CHUNK, shown.length - 1))
        .map((day, j) => tick(day, i + j))
        .join(''),
    )
  }
  const passed = chunks.map((d, i) => {
    const delay = round((i / chunks.length) * CYCLE.run)
    return `<path${live ? ` class="day" style="animation-delay:${delay}s"` : ''} d="${d}"/>`
  })
  const ahead = Array.from({ length: LAP - shown.length }, (_, i) => {
    const slot = shown.length + i
    return `M${onRing(center, RING.inner, slot)}L${onRing(center, RING.inner + 3, slot)}`
  })
  const today = shown.length - 1
  const [x, y] = onRing(center, reachOf(shown[today]) + 9, (firstSlot + today) % LAP).split(' ')
  // The pulse is timed so that one of its beats lands when the light arrives.
  const beat = round(CYCLE.run % CYCLE.pulse)
  return `<g stroke-linecap="round" stroke-width="1.5">
      <path stroke="${SLATE[800]}" d="${ahead.join('')}"/>
      <g stroke="${LIGHT.bright}">${passed.join('')}</g>
      <path stroke="${head}" stroke-width="2.4" d="${tick(shown[today], today)}"/>
    </g>
    ${live ? `<circle class="halo" style="animation-delay:${beat}s" cx="${x}" cy="${y}" r="3.6" fill="${head}"/>` : ''}
    <circle cx="${x}" cy="${y}" r="3.6" fill="${head}"/>`
}

/** The count, on wheels that each take one full turn and land on the digit they left. */
function odometer(count, { x, y, size }, live) {
  const digits = [...String(count)]
  const line = size * 1.1
  let pen = x - measure(digits.join(''), size, 600) / 2
  const wheels = digits.map((digit, i) => {
    const width = (glyph(digit, 600).advance * size) / EM
    const turn = live ? Array.from({ length: 11 }, (_, step) => String((Number(digit) + step) % 10)) : [digit]
    const faces = turn.map((face, step) =>
      text(face, { x: pen + width / 2, y: y + step * line, size, weight: 600, anchor: 'middle' }),
    )
    pen += width
    const motion = live
      ? ` class="wheel" style="--turn:translateY(-${round(10 * line)}px);animation-delay:${round(i * 0.12)}s"`
      : ''
    return `<g${motion}>${faces.join('')}</g>`
  })
  return `<g mask="url(#window)"><g${live ? ' filter="url(#spin)"' : ''}>${wheels.join('')}</g></g>`
}

function list(rows, { left, right, top }) {
  return rows.map(([label, value], i) => {
    const y = top + i * ROW
    return `<path stroke="${SLATE[900]}" d="M${left} ${y - 28.5}H${right}"/>
    ${text(label, { x: left, y, size: 15, fill: TEXT.muted })}
    ${text(value, { x: right, y, size: 15, weight: 600, anchor: 'end' })}`
  })
}

const countDays = (count) => `${count} ${count === 1 ? 'day' : 'days'}`

function facts({ days, current, longest }, run) {
  const peak = busiest(run)
  const left = LAP - run.length
  const running = [
    ['Longest streak', current === longest ? 'This one' : countDays(longest.length)],
    left > 0 ? ['Left to a full year', countDays(left)] : ['Full years', String(Math.floor(run.length / LAP))],
  ]
  return [
    ['Started', formatDate(run[0].date, 'full')],
    ['Busiest day', `${formatNumber(peak.count)} on ${formatDate(peak.date, 'day')}`],
    ...(run === current ? running : [['Ended', formatDate(run.at(-1).date, 'full')]]),
    [`All since ${days.find((day) => day.count > 0).date.slice(0, 4)}`, `${formatNumber(total(days))} contributions`],
  ]
}

/** The blur of a wheel at speed. It peaks as the wheels start and is gone before they land. */
const spin = ({ x, y, width, height }) => `
    <filter id="spin" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${width}" height="${height}">
      <feGaussianBlur stdDeviation="0 0">
        <animate attributeName="stdDeviation" values="0 0;0 7;0 0;0 0" keyTimes="0;.02;.12;1"
          dur="${CYCLE.length}s" repeatCount="indefinite"/>
      </feGaussianBlur>
    </filter>`

export function drawStreak(data, { size, live }) {
  const layout = SIZES[size]
  const { center, list: at } = layout
  // Between two streaks the card holds up the longest one.
  const running = data.current.length > 0
  const run = running ? data.current : data.longest
  const count = run.length
  const unit = count === 1 ? 'day in a row' : 'days in a row'
  const figure = { x: center.x, y: center.y + 18, size: 78 }
  const top = figure.y - 74
  const height = 92
  return panel({
    ...layout,
    label: `${countDays(count)} in a row on GitHub`,
    dots: true,
    style: live ? STYLE : '',
    defs: `<linearGradient id="rims" x2="0" y2="1">
      ${stops([0, '#fff', 0], [0.16, '#fff'], [0.84, '#fff'], [1, '#fff', 0])}
    </linearGradient>
    <mask id="window"><rect x="${center.x - 100}" y="${top}" width="200" height="${height}" fill="url(#rims)"/></mask>
    ${live ? spin({ x: center.x - 100, y: top - 20, width: 200, height: height + 40 }) : ''}`,
    body: `${ring(run, center, running ? EMBER : SLATE[400], live)}
    ${odometer(count, figure, live)}
    ${text(unit, { x: center.x, y: center.y + 50, size: 16, fill: TEXT.muted, anchor: 'middle' })}
    ${heading(running ? 'My streak' : 'My longest streak', LEGEND, { x: at.left, y: at.top })}
    ${list(facts(data, run), { ...at, top: at.top + 74 }).join('\n    ')}`,
  })
}
