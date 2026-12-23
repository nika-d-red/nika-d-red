// Sets One Sans as outlines, so a card looks the same in every browser and loads no font.
// The outlines are relative paths in font units, and a line of text is a join of them.

import FACE from './one-sans.json' with { type: 'json' }
import { mix, round, TEXT } from './theme.mjs'

export const EM = FACE.em
export const CAP = FACE.cap / FACE.em

/** Returns the outline and the advance of one character, in font units. */
export function glyph(char, weight) {
  const found = FACE[weight].glyphs[char]
  if (!found) throw new Error(`One Sans has no outline for "${char}"`)
  return { advance: found[0], outline: found[1] }
}

export const kerning = (left, right, weight) => FACE[weight].kerning[left + right] ?? 0

/** Blends one outline toward a heavier one. Both must hold the same commands in the same order. */
export function blendOutline(light, heavy, amount) {
  const targets = heavy.match(/-?\d+/g).map(Number)
  const from = light.match(/-?\d+/g).map(Number)
  let at = 0
  return light.replace(/([a-z ]?)(-?\d+)/g, (_, lead) => {
    const value = round(mix(from[at], targets[at], amount), 1)
    at += 1
    return `${lead === '' && value >= 0 ? ' ' : lead}${value}`
  })
}

function layout(string, weight) {
  let pen = 0
  const outlines = [...string].map((char, i, all) => {
    pen += i ? kerning(all[i - 1], char, weight) : 0
    const { advance, outline } = glyph(char, weight)
    const placed = outline && `M${pen} 0${outline}`
    pen += advance
    return placed
  })
  return { width: pen, outline: outlines.join('') }
}

export const measure = (string, size, weight = 400) => (layout(string, weight).width * size) / EM

/** A card's title with one or more quiet lines under it. */
export function heading(title, lines, { x, y }) {
  const quiet = [lines].flat().map((line, i) => text(line, { x, y: y + 26 + i * 20, size: 15, fill: TEXT.muted }))
  return [text(title, { x, y, size: 24, weight: 600 }), ...quiet].join('\n    ')
}

/** Draws one line of text on its baseline. */
export function text(string, { x, y, size, weight = 400, fill = TEXT.body, anchor = 'start' }) {
  const { width, outline } = layout(string, weight)
  const scale = size / EM
  const start = x - { start: 0, middle: width / 2, end: width }[anchor] * scale
  return `<path transform="translate(${round(start)} ${round(y)}) scale(${round(scale, 5)})" fill="${fill}" d="${outline}"/>`
}
