// The name in One Sans, with one wave passing through it. The wave swells each dot of the field and the
// weight of each letter as it goes by.
//
//   origin  ) ) )  A k s h a y   weight(r, t) = 1/2 + 1/2 sin(2 pi (t / period - r / length))
//                                r is the distance from the origin to a dot or a letter

import { EM, CAP, blendOutline, glyph, kerning, text } from './lib/type.mjs'
import { mix, panel, round, SINE, stops, TEXT } from './lib/theme.mjs'

const WAVE = { period: 8, length: 560 } // seconds, px
const LIGHT = 300
const HEAVY = 800
const DOTS = { step: 12, phases: 40, trough: 1.4, crest: 5, dim: 0.14, bright: 0.8 }

const SIZES = {
  wide: {
    width: 846,
    height: 304,
    origin: { x: -90, y: 430 },
    left: 44,
    size: 104,
    quiet: { x: 330, y: 240, rx: 470, ry: 74 },
    name: [['Akshay Hooda', 184]],
    lines: [
      ['Designer and engineer', 226, 20, 600, TEXT.body],
      ['I draw typefaces, write shaders and build interfaces, and every piece runs live.', 254, 16, 400, TEXT.muted],
    ],
  },
  narrow: {
    width: 390,
    height: 344,
    origin: { x: -90, y: 430 },
    left: 28,
    size: 88,
    quiet: { x: 150, y: 276, rx: 330, ry: 92 },
    name: [
      ['Akshay', 112],
      ['Hooda', 198],
    ],
    lines: [
      ['Designer and engineer', 238, 19, 600, TEXT.body],
      ['I draw typefaces, write shaders', 266, 16, 400, TEXT.muted],
      ['and build interfaces, and every', 288, 16, 400, TEXT.muted],
      ['piece runs live.', 310, 16, 400, TEXT.muted],
    ],
  },
}

const turnsAt = (point, origin) => Math.hypot(point.x - origin.x, point.y - origin.y) / WAVE.length

/** The height of the wave at the first frame, from 0 to 1. */
const waveAt = (turns) => 0.5 - 0.5 * Math.sin(2 * Math.PI * turns)

/** Swings an attribute between its two ends, in step with the wave at a point `turns` away from the origin. */
function swing(tag, turns, low, high) {
  const lead = turns - 0.25 - Math.floor(turns - 0.25)
  return `<${tag} values="${low};${high};${low}" keyTimes="0;.5;1" calcMode="spline" keySplines="${SINE};${SINE}" dur="${WAVE.period}s" begin="${round((lead - 1) * WAVE.period, 3)}s" repeatCount="indefinite"/>`
}

function field({ width, height, origin }, live) {
  const phases = Array.from({ length: DOTS.phases }, () => '')
  for (let y = DOTS.step / 2; y < height; y += DOTS.step) {
    for (let x = DOTS.step / 2; x < width; x += DOTS.step) {
      phases[Math.floor((turnsAt({ x, y }, origin) % 1) * DOTS.phases)] += `M${x} ${y}h0`
    }
  }
  const drawn = phases.map((dots, i) => {
    const turns = (i + 0.5) / DOTS.phases
    const height = waveAt(turns)
    const motion = live
      ? swing('animate attributeName="stroke-width"', turns, DOTS.trough, DOTS.crest) +
        swing('animate attributeName="stroke-opacity"', turns, DOTS.dim, DOTS.bright)
      : ''
    return `<path stroke-width="${round(mix(DOTS.trough, DOTS.crest, height))}" stroke-opacity="${round(mix(DOTS.dim, DOTS.bright, height))}" d="${dots}">${motion}</path>`
  })
  return `<g mask="url(#sky)" stroke="#fff" stroke-linecap="round">${drawn.join('')}</g>`
}

function letters(line, baseline, { left, size, origin }, live) {
  const scale = size / EM
  let pen = 0
  // A letter widens as it gains weight, so it also carries the sway of every letter before it. Each sway is a
  // sine of one frequency, and a sum of those is one sine, held here as its two components.
  const sway = { sine: 0, cosine: 0 }
  return [...line].map((char, i, all) => {
    const light = glyph(char, LIGHT)
    const heavy = glyph(char, HEAVY)
    if (i > 0) pen += (kerning(all[i - 1], char, LIGHT) + kerning(all[i - 1], char, HEAVY)) / 2
    const width = (light.advance + heavy.advance) / 2
    const turns = turnsAt({ x: left + (pen + width / 2) * scale, y: baseline - (CAP * size) / 2 }, origin)
    const x = left + pen * scale
    const reach = Math.hypot(sway.sine, sway.cosine) * scale
    const swayTurns = Math.atan2(sway.sine, sway.cosine) / (2 * Math.PI)
    const place = (offset) => `${round(x + offset)} ${baseline}`
    pen += width
    sway.sine += ((heavy.advance - light.advance) / 2) * Math.sin(2 * Math.PI * turns)
    sway.cosine += ((heavy.advance - light.advance) / 2) * Math.cos(2 * Math.PI * turns)
    if (!light.outline) return ''
    const start = place(reach * (2 * waveAt(swayTurns) - 1))
    const slide = live
      ? swing('animateTransform attributeName="transform" type="translate"', swayTurns, place(-reach), place(reach))
      : ''
    const swell = live ? swing('animate attributeName="d"', turns, light.outline, heavy.outline) : ''
    return `<g transform="translate(${start})">${slide}<path transform="scale(${round(scale, 5)})" d="${blendOutline(light.outline, heavy.outline, waveAt(turns))}">${swell}</path></g>`
  })
}

export function drawHero(_, { size, live }) {
  const layout = SIZES[size]
  const { quiet } = layout
  const name = layout.name.flatMap(([line, baseline]) => letters(line, baseline, layout, live))
  const lines = layout.lines.map(([string, y, fontSize, weight, fill]) =>
    text(string, { x: layout.left + 2, y, size: fontSize, weight, fill }),
  )
  return panel({
    ...layout,
    label: 'Akshay Hooda, designer and engineer',
    defs: `<radialGradient id="glow" cx=".8" cy=".12" r=".85">${stops([0, '#fff'], [1, '#fff', 0.1])}</radialGradient>
    <radialGradient id="quiet">${stops([0.5, '#000'], [1, '#000', 0])}</radialGradient>
    <mask id="sky">
      <rect width="${layout.width}" height="${layout.height}" fill="url(#glow)"/>
      <ellipse cx="${quiet.x}" cy="${quiet.y}" rx="${quiet.rx}" ry="${quiet.ry}" fill="url(#quiet)"/>
    </mask>`,
    body: `${field(layout, live)}
    <g fill="${TEXT.body}">${name.join('')}</g>
    ${lines.join('\n    ')}`,
  })
}
