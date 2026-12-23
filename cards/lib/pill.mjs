// A pill holds a mark and a name. A mark in icons.json carries a colour that reads on the pill, or takes the text's ink.

import ICONS from './icons.json' with { type: 'json' }
import { CAP, measure, text } from './type.mjs'
import { round, SLATE, stops, TEXT } from './theme.mjs'

const MARK = { width: 20, height: 16 } // px, the room a mark may fill
const SPACE = { start: 11, gap: 8, end: 13 } // px
const CORNER = 9

function markWidth({ box: [width, height] }) {
  return width * Math.min(MARK.width / width, MARK.height / height)
}

export const PILL_DEFS = `<linearGradient id="pill" x2="0" y2="1">${stops([0, SLATE[900]], [1, SLATE[950]])}</linearGradient>`

export function pillWidth({ label, icon }, size) {
  const mark = icon ? markWidth(ICONS[icon]) + SPACE.gap : 2
  return round(SPACE.start + mark + measure(label, size, 600) + SPACE.end)
}

export function pill({ label, icon }, { x, y, height, size, glint = '' }) {
  const width = pillWidth({ label, icon }, size)
  const shape = `x="${round(x + 0.5)}" y="${round(y + 0.5)}" width="${round(width - 1)}" height="${height - 1}" rx="${CORNER}"`
  const middle = y + height / 2
  let pen = x + SPACE.start + (icon ? 0 : 2)
  let mark = ''
  if (icon) {
    const { box, color = TEXT.body, path, stroke } = ICONS[icon]
    const scale = markWidth(ICONS[icon]) / box[0]
    const ink = stroke
      ? `stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"`
      : `fill="${color}"`
    mark = `<path transform="translate(${round(pen)} ${round(middle - (box[1] * scale) / 2)}) scale(${round(scale, 5)})" ${ink} d="${path}"/>`
    pen += markWidth(ICONS[icon]) + SPACE.gap
  }
  return `<rect ${shape} fill="url(#pill)" stroke="${SLATE[800]}"/>${glint && `<rect ${shape} ${glint}/>`}${mark}${text(label, { x: pen, y: middle + (CAP * size) / 2, size, weight: 600, fill: TEXT.body })}`
}
