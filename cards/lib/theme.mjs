// The slate and the one hue that every card is drawn in, and the panel that every card sits on.

/** GitHub's own dark neutrals, from its page at 1000 to its text at 50, so a card belongs to the page around it. */
export const SLATE = {
  50: '#f0f6fc',
  100: '#d7dee5',
  200: '#bfc6cd',
  300: '#a8afb7',
  400: '#9198a1',
  500: '#656c76',
  600: '#515861',
  700: '#3d444d',
  800: '#2f353d',
  900: '#212830',
  950: '#151b23',
  975: '#11161d',
  1000: '#0d1117',
}

export const TEXT = { body: SLATE[50], muted: SLATE[400] }

/** The light that falls on a panel. Dots, glints and lit edges are drawn in it, and so is every mark that stands for work. */
export const LIGHT = { deep: '#3b4c66', dim: '#89a0c1', bright: '#cbe0fc' }

/** The one hue. It marks the live end of something, such as today or the head of the snake. */
export const EMBER = '#ff6d35'

/** A sine in and out as an SMIL key spline, so a value moves the way a wave does. */
export const SINE = '.37 0 .63 1'

/** The ground of a panel, lit from the top left. It falls to one step above the page. */
const STAGE = ['#1a2535', SLATE[975]]
const CORNER = 14
const DOT_STEP = 10

export const round = (value, places = 2) => Number(value.toFixed(places))

export const mix = (from, to, amount) => from + (to - from) * amount

/** Blends two hex colours. */
export function blend(from, to, amount) {
  const channels = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))
  const target = channels(to)
  const mixed = channels(from).map((channel, i) => Math.round(mix(channel, target[i], amount)))
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

/** The light at a strength from 0 to 1. */
export const lightAt = (strength) =>
  strength < 0.5 ? blend(LIGHT.deep, LIGHT.dim, strength * 2) : blend(LIGHT.dim, LIGHT.bright, strength * 2 - 1)

/** Gradient stops, each as [offset, colour, opacity]. */
export const stops = (...list) =>
  list
    .map(([offset, color, opacity = 1]) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`)
    .join('')

/** The root of a standalone picture. */
export const svg = ({ width, height, label }, children) => `<svg xmlns="http://www.w3.org/2000/svg"
  width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"
  fill="none" role="img" aria-label="${label}">
  <title>${label}</title>
  ${children}
</svg>
`

/** Wraps a card's drawing in the lit panel. `dots` adds the dot field that fades toward the edges. */
export function panel({ width, height, label, defs = '', style = '', dots = false, body }) {
  const edge = `x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="${CORNER - 0.5}"`
  const field = `
    <pattern id="dots" width="${DOT_STEP}" height="${DOT_STEP}" patternUnits="userSpaceOnUse">
      <circle cx="${DOT_STEP / 2}" cy="${DOT_STEP / 2}" r=".8" fill="${LIGHT.bright}" fill-opacity=".2"/>
    </pattern>
    <radialGradient id="fade">${stops([0.4, '#fff'], [1, '#fff', 0])}</radialGradient>
    <mask id="field"><rect width="${width}" height="${height}" fill="url(#fade)"/></mask>`
  const drawing = `<defs>
    <radialGradient id="stage" cx="0" cy="0" r="1" gradientTransform="translate(.22 0) scale(1.2 .9)">
      ${stops([0, STAGE[0]], [0.72, STAGE[1]])}
    </radialGradient>
    <linearGradient id="lit" x2="1" y2="0">${stops([0, LIGHT.bright, 0.2], [0.7, LIGHT.bright, 0.04])}</linearGradient>
    <clipPath id="panel"><rect width="${width}" height="${height}" rx="${CORNER}"/></clipPath>${dots ? field : ''}
    ${defs}
  </defs>${style ? `\n  <style>${style}</style>` : ''}
  <g clip-path="url(#panel)">
    <rect width="${width}" height="${height}" fill="url(#stage)"/>
    ${dots ? `<rect width="${width}" height="${height}" fill="url(#dots)" mask="url(#field)"/>` : ''}
    ${body}
  </g>
  <rect ${edge} stroke="${SLATE[800]}"/>
  <path d="M${CORNER} .5H${width - CORNER}" stroke="url(#lit)"/>`
  return svg({ width, height, label }, drawing)
}
