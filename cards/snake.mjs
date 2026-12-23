// The contribution graph with a snake on it. The route is a walk around a random tree, so the snake visits
// every day once, never crosses itself and ends where it began. The date seeds the tree, so each day has its
// own route.
//
//   tree on a grid of half size      the walk keeps the tree on its right hand
//        o---o   o                        +--> +-->+   +-->+
//            |   |                        |  o---o |   | o |
//            o---o                        +<--+  | +-->+ | |

import { lastWeeks, levelScale } from './lib/stats.mjs'
import { heading } from './lib/type.mjs'
import { blend, EMBER, lightAt, mix, panel, round, SLATE, stops } from './lib/theme.mjs'

const LOOP = 46 // seconds for the whole route
const START = 0.3 // share of the route behind the snake at the first frame
const REGROW = 0.6 // share of the loop after which an eaten day comes back
const EATEN = 0.24 // size of an eaten day
/** The length of a turn as a share of a straight step. A turn is one quadratic curve around the cell. */
const TURN = (Math.SQRT2 + Math.log(1 + Math.SQRT2)) / (2 * Math.SQRT2)
const LEVELS = [SLATE[900], ...[0, 0.35, 0.65, 1].map(lightAt)]
/** The body is a stack of strokes that all end at the head, so it tapers and cools toward the tail. */
const BODY = Array.from({ length: 10 }, (_, i) => {
  const share = i / 9
  return {
    cells: mix(16, 2, share),
    width: mix(0.2, 0.74, share ** 0.7),
    color: blend(SLATE[900], EMBER, mix(0.2, 1, share)),
  }
})

const SIZES = {
  wide: { width: 846, height: 244, weeks: 53, left: 28, top: 104 },
  narrow: { width: 390, height: 246, weeks: 25, left: 22, top: 112 },
}

const STYLE = `
    @keyframes eat { 0%, 62%, 100% { transform: none } .4%, ${REGROW * 100}% { transform: scale(${EATEN}) } }
    .day { transform-box: fill-box; transform-origin: center; animation: eat ${LOOP}s linear infinite }
  `

/** A repeatable stream of numbers from 0 to 1 for a text seed. */
export function randomFrom(seed) {
  let state = [...seed].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261)
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let bits = Math.imul(state ^ (state >>> 15), state | 1)
    bits ^= bits + Math.imul(bits ^ (bits >>> 7), bits | 61)
    return ((bits ^ (bits >>> 14)) >>> 0) / 2 ** 32
  }
}

function growTree(columns, rows, random) {
  const links = new Set()
  const seen = new Set(['0,0'])
  const trail = [[0, 0]]
  while (trail.length > 0) {
    const [x, y] = trail.at(-1)
    const free = [
      [x + 1, y],
      [x, y + 1],
      [x - 1, y],
      [x, y - 1],
    ].filter(([a, b]) => a >= 0 && b >= 0 && a < columns && b < rows && !seen.has(`${a},${b}`))
    if (free.length === 0) {
      trail.pop()
      continue
    }
    const next = free[Math.floor(random() * free.length)]
    links.add(`${x},${y} ${next}`).add(`${next} ${x},${y}`)
    seen.add(String(next))
    trail.push(next)
  }
  return links
}

/** Returns every cell of an even grid in walking order. The last cell touches the first. */
export function walk(columns, rows, random) {
  const links = growTree(columns / 2, rows / 2, random)
  const cells = []
  let [x, y] = [0, 0]
  do {
    cells.push([x, y])
    const [treeX, treeY, right, low] = [x >> 1, y >> 1, x % 2 === 1, y % 2 === 1]
    const linked = (dx, dy) => links.has(`${treeX},${treeY} ${treeX + dx},${treeY + dy}`)
    if (!right && !low) [x, y] = linked(0, -1) ? [x, y - 1] : [x + 1, y]
    else if (right && !low) [x, y] = linked(1, 0) ? [x + 1, y] : [x, y + 1]
    else if (right && low) [x, y] = linked(0, 1) ? [x, y + 1] : [x - 1, y]
    else [x, y] = linked(-1, 0) ? [x - 1, y] : [x, y - 1]
  } while (x !== 0 || y !== 0)
  return cells
}

/** Turns the walk into a smooth closed path, with the distance from the start to the middle of each cell. */
function trace(cells, { left, top }, step) {
  const place = ([x, y]) => [round(left + (x + 0.5) * step), round(top + (y + 0.5) * step)].join(' ')
  const between = (a, b) => place([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])
  const reached = new Map()
  let length = 0
  let d = `M${between(cells.at(-1), cells[0])}`
  cells.forEach((cell, i) => {
    const before = cells.at(i - 1)
    const after = cells[(i + 1) % cells.length]
    const straight = before[0] === after[0] || before[1] === after[1]
    const stride = straight ? step : step * TURN
    reached.set(String(cell), length + stride / 2)
    length += stride
    d += straight ? `L${between(cell, after)}` : `Q${place(cell)} ${between(cell, after)}`
  })
  return { d, length, reached }
}

function snake({ length }, step, live) {
  const looped = `dur="${LOOP}s" begin="-${START * LOOP}s" repeatCount="indefinite"`
  const body = BODY.map(({ cells, width, color }) => {
    const part = cells * step
    const slide = live
      ? `<animate attributeName="stroke-dashoffset" from="${round(part)}" to="${round(part - length)}" ${looped}/>`
      : ''
    return `<use href="#route" stroke-width="${round(width * step)}" stroke="${color}" stroke-dasharray="${round(part)} ${round(length - part)}" stroke-dashoffset="${round(part - START * length)}">${slide}</use>`
  })
  const eye = (side) =>
    `<circle cx="${round(step * 0.12)}" cy="${round(side * step * 0.17)}" r="${round(step * 0.09)}" fill="${SLATE[1000]}"/>`
  const still = `keyPoints="${START};${START}" keyTimes="0;1" calcMode="linear" dur="1s" fill="freeze"`
  return `<g stroke-linecap="round" stroke-linejoin="round">${body.join('')}</g>
    <g>
      <circle r="${round(step * 2.6)}" fill="url(#warmth)"/>
      <circle r="${round(step * 0.42)}" fill="${EMBER}"/>${eye(-1)}${eye(1)}
      <animateMotion rotate="auto" ${live ? looped : still}><mpath href="#route"/></animateMotion>
    </g>`
}

export function drawSnake({ days }, { size, live }) {
  const layout = SIZES[size]
  const step = (layout.width - 2 * layout.left) / layout.weeks
  const weeks = lastWeeks(days, layout.weeks)
  const levelOf = levelScale(weeks.flat())
  // The walk needs an even grid, so the snake also gets one lane under the last day and one after the last week.
  const cells = walk(layout.weeks + 1, 8, randomFrom(days.at(-1).date))
  const route = trace(cells, layout, step)
  const edge = step * 0.78
  const squares = weeks.flatMap((week, x) =>
    week.map((day, y) => {
      const wait = (route.reached.get(`${x},${y}`) / route.length - START + 1) % 1
      const eaten = 1 - wait < REGROW
      const side = !live && eaten ? edge * EATEN : edge
      const inset = (step - side) / 2
      const motion = live ? ` class="day" style="animation-delay:${round((wait - 1) * LOOP)}s"` : ''
      return `<rect${motion} x="${round(layout.left + x * step + inset)}" y="${round(layout.top + y * step + inset)}" width="${round(side)}" height="${round(side)}" rx="${round(side * 0.28)}" fill="${LEVELS[levelOf(day.count)]}"/>`
    }),
  )
  const lines =
    size === 'wide'
      ? ['It eats every day once, and it takes a new route each morning.']
      : ['It eats every day once, and it takes', 'a new route each morning.']
  return panel({
    ...layout,
    label: 'A snake that eats the contribution graph',
    style: live ? STYLE : '',
    defs: `<path id="route" pathLength="${round(route.length)}" d="${route.d}z"/>
    <radialGradient id="warmth">${stops([0, EMBER, 0.3], [1, EMBER, 0])}</radialGradient>`,
    body: `${heading('Contribution snake', lines, { x: layout.left, y: 48 })}
    ${squares.join('')}
    ${snake(route, step, live)}`,
  })
}
