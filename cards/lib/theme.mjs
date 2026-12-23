// The greys and the one hue that every card is drawn in, and the panel that every card sits on.

export const GREY = {
  50: '#f3f3f3',
  100: '#d8d8d8',
  200: '#bdbdbd',
  300: '#a2a2a2',
  400: '#888888',
  500: '#6f6f6f',
  600: '#595959',
  700: '#454545',
  800: '#333333',
  900: '#242424',
  950: '#191919',
  975: '#141414',
  1000: '#0f0f0f',
}

export const TEXT = { body: GREY[50], muted: GREY[400], hint: GREY[500] }

/** The one hue. It marks the live end of something, such as today or the head of the snake. */
export const EMBER = '#ff6d35'

/** A sine in and out as an SMIL key spline, so a value moves the way a wave does. */
export const SINE = '.37 0 .63 1'

/** The ground of a panel, lit from the top left. */
const STAGE = ['#1d1d1d', '#111111']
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
      <circle cx="${DOT_STEP / 2}" cy="${DOT_STEP / 2}" r=".8" fill="#fff" fill-opacity=".16"/>
    </pattern>
    <radialGradient id="fade">${stops([0.4, '#fff'], [1, '#fff', 0])}</radialGradient>
    <mask id="field"><rect width="${width}" height="${height}" fill="url(#fade)"/></mask>`
  const drawing = `<defs>
    <radialGradient id="stage" cx="0" cy="0" r="1" gradientTransform="translate(.22 0) scale(1.2 .9)">
      ${stops([0, STAGE[0]], [0.72, STAGE[1]])}
    </radialGradient>
    <linearGradient id="lit" x2="1" y2="0">${stops([0, '#fff', 0.16], [0.7, '#fff', 0.03])}</linearGradient>
    <clipPath id="panel"><rect width="${width}" height="${height}" rx="${CORNER}"/></clipPath>${dots ? field : ''}
    ${defs}
  </defs>${style ? `\n  <style>${style}</style>` : ''}
  <g clip-path="url(#panel)">
    <rect width="${width}" height="${height}" fill="url(#stage)"/>
    ${dots ? `<rect width="${width}" height="${height}" fill="url(#dots)" mask="url(#field)"/>` : ''}
    ${body}
  </g>
  <rect ${edge} stroke="${GREY[800]}"/>
  <path d="M${CORNER} .5H${width - CORNER}" stroke="url(#lit)"/>`
  return svg({ width, height, label }, drawing)
}
