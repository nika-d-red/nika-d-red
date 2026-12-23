// The link pills under the headline. Each one is its own picture, because a README can only link a whole picture.

import { PILL_DEFS, pill, pillWidth } from './lib/pill.mjs'
import { svg } from './lib/theme.mjs'

const LINKS = {
  site: { label: 'akhooda.com', icon: 'akhooda' },
  linkedin: { label: 'LinkedIn', icon: 'linkedin' },
  x: { label: 'X', icon: 'x' },
  instagram: { label: 'Instagram', icon: 'instagram' },
  email: { label: 'Email', icon: 'gmail' },
  experiments: { label: 'Experiments', icon: 'globe' },
}

const HEIGHT = 36
const AIR = 4 // px above and below, so two rows of pills never touch on a phone
const SIZE = 15

/** Returns one standalone SVG for each link, by name. */
export function drawLinks() {
  return Object.fromEntries(
    Object.entries(LINKS).map(([name, link]) => {
      const width = Math.ceil(pillWidth(link, SIZE))
      const drawing = pill(link, { x: 0, y: AIR, height: HEIGHT, size: SIZE })
      return [name, svg({ width, height: HEIGHT + 2 * AIR, label: link.label }, `<defs>${PILL_DEFS}</defs>${drawing}`)]
    }),
  )
}
