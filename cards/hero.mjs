// The headline, with one wave of light passing through it. The wave swells each dot of the field, and each letter
// gains weight and brightness as it goes by.
//
//   origin  ) ) )  D e s i g n   light(r, t) = 1/2 + 1/2 sin(2 pi (t / period - r / length))
//                                r is the distance from the origin to a dot or a letter

import HEADLINE from './lib/headline.json' with { type: 'json' }
import { blendOutline, text } from './lib/type.mjs'
import { blend, LIGHT, mix, panel, round, SINE, stops, TEXT } from './lib/theme.mjs'

const WAVE = { period: 8, length: 560 } // seconds, px
const DOTS = { step: 12, phases: 40, trough: 1.4, crest: 5, dim: 0.14, bright: 0.8 }
/** The share of the quiet ellipse that holds no dot at all, so the headline has clear ground. */
const CLEAR = 0.6
const ROLE = 'Staff Design Engineer at FOX'

const SIZES = {
  wide: {
    width: 846,
    height: 356,
    origin: { x: -90, y: 470 },
    left: 42,
    size: 100,
    quiet: { x: 400, y: 250, rx: 640, ry: 165 },
    headline: [
      ['Design with purpose,', 170],
      ['impact with vision', 266],
    ],
    role: { y: 322, size: 20 },
  },
  narrow: {
    width: 390,
    height: 428,
    origin: { x: -90, y: 470 },
    left: 26,
    size: 80,
    quiet: { x: 195, y: 250, rx: 440, ry: 270 },
    headline: [
      ['Design with', 116],
      ['purpose,', 194],
      ['impact with', 272],
      ['vision', 350],
    ],
    role: { y: 398, size: 19 },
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

function field({ width, height, origin, quiet }, live) {
  const phases = Array.from({ length: DOTS.phases }, () => '')
  for (let y = DOTS.step / 2; y < height; y += DOTS.step) {
    for (let x = DOTS.step / 2; x < width; x += DOTS.step) {
      if (Math.hypot((x - quiet.x) / quiet.rx, (y - quiet.y) / quiet.ry) < CLEAR) continue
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
  return `<g mask="url(#sky)" stroke="${LIGHT.bright}" stroke-linecap="round">${drawn.join('')}</g>`
}

/** The letters of a line. Each one is its advance when light and when heavy, then its outline when light and when heavy. */
const spell = (line) =>
  line.split(' ').flatMap((word, i) => [...(i > 0 ? [HEADLINE.space] : []), ...HEADLINE.words[word]])

function letters(line, baseline, { left, size, origin }, live) {
  const scale = size / HEADLINE.em
  let pen = 0
  // A letter widens as it gains weight, so it also carries the sway of every letter before it. Each sway is a
  // sine of one frequency, and a sum of those is one sine, held here as its two components.
  const sway = { sine: 0, cosine: 0 }
  return spell(line).map(([narrow, wide, light, heavy]) => {
    const width = (narrow + wide) / 2
    const turns = turnsAt({ x: left + (pen + width / 2) * scale, y: baseline - (HEADLINE.cap / 2) * scale }, origin)
    const x = left + pen * scale
    const reach = Math.hypot(sway.sine, sway.cosine) * scale
    const swayTurns = Math.atan2(sway.sine, sway.cosine) / (2 * Math.PI)
    const place = (offset) => `${round(x + offset)} ${baseline}`
    pen += width
    sway.sine += ((wide - narrow) / 2) * Math.sin(2 * Math.PI * turns)
    sway.cosine += ((wide - narrow) / 2) * Math.cos(2 * Math.PI * turns)
    if (!light) return ''
    const lit = waveAt(turns)
    const start = place(reach * (2 * waveAt(swayTurns) - 1))
    const slide = live
      ? swing('animateTransform attributeName="transform" type="translate"', swayTurns, place(-reach), place(reach))
      : ''
    const swell = live
      ? swing('animate attributeName="d"', turns, light, heavy) +
        swing('animate attributeName="fill"', turns, LIGHT.dim, TEXT.body)
      : ''
    return `<g transform="translate(${start})">${slide}<path transform="scale(${round(scale, 5)})" fill="${blend(LIGHT.dim, TEXT.body, lit)}" d="${blendOutline(light, heavy, lit)}">${swell}</path></g>`
  })
}

export function drawHero(_, { size, live }) {
  const layout = SIZES[size]
  const { headline, quiet, role } = layout
  return panel({
    ...layout,
    label: `${headline.map(([line]) => line).join(' ')}. ${ROLE}`,
    defs: `<radialGradient id="glow" cx=".8" cy=".12" r=".85">${stops([0, '#fff'], [1, '#fff', 0.1])}</radialGradient>
    <radialGradient id="quiet">${stops([CLEAR, '#000'], [1, '#000', 0])}</radialGradient>
    <mask id="sky">
      <rect width="${layout.width}" height="${layout.height}" fill="url(#glow)"/>
      <ellipse cx="${quiet.x}" cy="${quiet.y}" rx="${quiet.rx}" ry="${quiet.ry}" fill="url(#quiet)"/>
    </mask>`,
    body: `${field(layout, live)}
    ${headline.flatMap(([line, baseline]) => letters(line, baseline, layout, live)).join('')}
    ${text(ROLE, { ...role, x: layout.left + 4, weight: 600 })}`,
  })
}
