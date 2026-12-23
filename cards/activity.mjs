// The last 30 days as one line. A light runs along it and lands on today.

import { busiest, formatDate, formatNumber, total } from './lib/stats.mjs'
import { heading, measure, text } from './lib/type.mjs'
import { EMBER, LIGHT, panel, round, SLATE, stops, TEXT } from './lib/theme.mjs'

const SPAN = 30 // days
const CYCLE = { length: 8, run: 3.2 } // seconds
const COMET = 9 // percent of the line

const SIZES = {
  wide: { width: 846, height: 300, plot: { left: 72, right: 810, top: 112, bottom: 254 }, dates: 5 },
  narrow: { width: 390, height: 300, plot: { left: 58, right: 366, top: 118, bottom: 254 }, dates: 3 },
}

/** The share of the cycle at which the light lands on today, in percent. */
const LANDING = (CYCLE.run / CYCLE.length) * 100

const STYLE = `
    @keyframes run { 0% { stroke-dashoffset: ${COMET} } ${LANDING}%, 100% { stroke-dashoffset: -100 } }
    @keyframes pulse {
      0%, ${LANDING - 2}% { transform: scale(1); opacity: 0 }
      ${LANDING}% { transform: scale(1); opacity: .8 }
      60%, 100% { transform: scale(6); opacity: 0 }
    }
    .comet { animation: run ${CYCLE.length}s cubic-bezier(.45, 0, .55, 1) infinite }
    .halo {
      transform-box: fill-box; transform-origin: center;
      animation: pulse ${CYCLE.length}s cubic-bezier(.23, 1, .32, 1) infinite;
    }
  `

/** The smallest round number at or above a value, such as 250 for 209. */
export function roundUp(value) {
  const unit = 10 ** Math.floor(Math.log10(Math.max(value, 1)))
  return [1, 2, 2.5, 5, 10].map((factor) => factor * unit).find((limit) => limit >= value)
}

/** A smooth line through evenly spaced points that never rises above or falls below its data. */
export function smooth(points) {
  const step = points[1][0] - points[0][0]
  const rise = points.slice(1).map((point, i) => (point[1] - points[i][1]) / step)
  const slope = points.map((_, i) => {
    const [before, after] = [rise[i - 1] ?? 0, rise[i] ?? 0]
    if (before * after <= 0) return 0
    return Math.sign(after) * Math.min(Math.abs(before + after) / 2, 3 * Math.abs(before), 3 * Math.abs(after))
  })
  const curves = points.slice(1).map(([x, y], i) => {
    const [fromX, fromY] = points[i]
    return `C${[fromX + step / 3, fromY + (slope[i] * step) / 3, x - step / 3, y - (slope[i + 1] * step) / 3, x, y].map((n) => round(n)).join(' ')}`
  })
  return `M${round(points[0][0])} ${round(points[0][1])}${curves.join('')}`
}

export function drawActivity({ days }, { size, live }) {
  const layout = SIZES[size]
  const { left, right, top, bottom } = layout.plot
  const shown = days.slice(-SPAN)
  const peak = busiest(shown)
  const ceiling = roundUp(peak.count)
  const xOf = (i) => left + (i * (right - left)) / (SPAN - 1)
  const yOf = (count) => bottom - (count / ceiling) * (bottom - top)
  const points = shown.map((day, i) => [xOf(i), yOf(day.count)])
  const line = smooth(points)
  const grid = [0, ceiling / 2, ceiling].map((count) => {
    const y = round(yOf(count)) + 0.5
    return `<path stroke="${count === 0 ? SLATE[800] : SLATE[900]}" d="M${left} ${y}H${right}"/>${text(formatNumber(count), { x: left - 14, y: y + 4, size: 12.5, fill: TEXT.muted, anchor: 'end' })}`
  })
  const dates = Array.from({ length: layout.dates }, (_, i) => {
    const day = Math.round((i * (SPAN - 1)) / (layout.dates - 1))
    const anchor = { 0: 'start', [layout.dates - 1]: 'end' }[i] ?? 'middle'
    const name = day === SPAN - 1 ? 'Today' : formatDate(shown[day].date, 'short')
    return text(name, { x: xOf(day), y: bottom + 24, size: 12.5, fill: TEXT.muted, anchor })
  })
  const [peakX, peakY] = points[shown.indexOf(peak)]
  const peakName = `${formatNumber(peak.count)} on ${formatDate(peak.date, 'day')}`
  const room = measure(peakName, 13.5, 600) / 2
  const [todayX, todayY] = points.at(-1).map((n) => round(n))
  const title = { x: size === 'wide' ? 28 : 24, y: 48 }
  const sum = formatNumber(total(shown))
  const average = formatNumber(Math.round(total(shown) / SPAN))
  const nameX = Math.min(Math.max(peakX, left + room), right - room)
  const comet = `<path class="comet" pathLength="100" stroke="${EMBER}" stroke-width="3" stroke-linecap="round"
      stroke-dasharray="${COMET} 200" d="${line}"/>`
  return panel({
    ...layout,
    label: `${sum} contributions in the last ${SPAN} days`,
    style: live ? STYLE : '',
    defs: `<linearGradient id="fill" x2="0" y2="1">${stops([0, LIGHT.dim, 0.5], [1, LIGHT.dim, 0])}</linearGradient>`,
    body: `${heading(`The last ${SPAN} days`, `${sum} contributions, about ${average} a day.`, title)}
    ${grid.join('')}
    <path fill="url(#fill)" d="${line}V${bottom}H${left}z"/>
    <path stroke="${SLATE[50]}" stroke-width="2" stroke-linejoin="round" d="${line}"/>
    ${live ? comet : ''}
    <circle cx="${round(peakX)}" cy="${round(peakY)}" r="3.4" fill="${SLATE[50]}"/>
    ${text(peakName, { x: nameX, y: peakY - 12, size: 13.5, weight: 600, anchor: 'middle' })}
    ${live ? `<circle class="halo" cx="${todayX}" cy="${todayY}" r="4" fill="${EMBER}"/>` : ''}
    <circle cx="${todayX}" cy="${todayY}" r="4.4" fill="${EMBER}" stroke="${SLATE[975]}" stroke-width="2"/>
    ${dates.join('')}`,
  })
}
