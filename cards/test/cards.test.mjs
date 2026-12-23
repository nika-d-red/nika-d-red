import assert from 'node:assert/strict'
import { test } from 'node:test'
import { roundUp, smooth } from '../activity.mjs'
import { parseCalendar } from '../lib/calendar.mjs'
import { lastWeeks, levelScale, streaks, total } from '../lib/stats.mjs'
import HEADLINE from '../lib/headline.json' with { type: 'json' }
import { blendOutline, measure } from '../lib/type.mjs'
import { randomFrom, walk } from '../snake.mjs'
import { drawActivity } from '../activity.mjs'
import { drawHero } from '../hero.mjs'
import { drawSnake } from '../snake.mjs'
import { drawStreak } from '../streak.mjs'
import { drawTools } from '../tools.mjs'
import { drawYear } from '../year.mjs'

const DAY = 86_400_000

/** Builds days that end on a date, one per count. */
function daysUntil(last, counts) {
  const end = Date.parse(last)
  return counts.map((count, i) => ({
    date: new Date(end - (counts.length - 1 - i) * DAY).toISOString().slice(0, 10),
    count,
  }))
}

const lengths = ({ current, longest }) => [current.length, longest.length]

test('the calendar page reads as days in order, and a tooltip of another cell is skipped', () => {
  const html = `
    <td data-date="2026-12-23" id="day-3-51" data-level="2"></td><td data-date="2026-12-22" id="day-2-51"></td>
    <td data-date="2026-04-18" id="day-6-16"></td>
    <tool-tip id="a" for="day-3-51" popover="manual">1 contribution on December 23rd.</tool-tip>
    <tool-tip id="b" for="day-2-51" popover="manual">No contributions on December 22nd.</tool-tip>
    <tool-tip id="c" for="day-6-16" popover="manual">1,822 contributions on April 18th.</tool-tip>
    <tool-tip id="d" for="legend-2" popover="manual">12 contributions</tool-tip>`
  assert.deepEqual(parseCalendar(html), [
    { date: '2026-04-18', count: 1822 },
    { date: '2026-12-22', count: 0 },
    { date: '2026-12-23', count: 1 },
  ])
})

test('a streak runs back from today to the last empty day', () => {
  assert.deepEqual(lengths(streaks(daysUntil('2026-12-23', [5, 5, 5, 5, 0, 1, 2, 3]))), [3, 4])
})

test('an empty today keeps the streak of yesterday alive', () => {
  assert.deepEqual(lengths(streaks(daysUntil('2026-12-23', [0, 1, 2, 3, 0]))), [3, 3])
})

test('two empty days end the streak', () => {
  assert.deepEqual(lengths(streaks(daysUntil('2026-12-23', [1, 2, 3, 0, 0]))), [0, 3])
})

test('the current streak is the longest one when they tie', () => {
  const { current, longest } = streaks(daysUntil('2026-12-23', [1, 1, 0, 1, 1]))
  assert.equal(current, longest)
})

test('weeks start on Sunday and the current week stops at today', () => {
  const weeks = lastWeeks(daysUntil('2026-12-23', Array(400).fill(1)), 53)
  assert.equal(weeks.length, 53)
  assert.equal(weeks[0][0].date, '2025-12-21')
  assert.deepEqual(
    weeks.at(-1).map((day) => day.date),
    ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23'],
  )
  assert.equal(total(weeks.flat()), 52 * 7 + 4)
})

test('levels follow the quartiles of the active days', () => {
  const levelOf = levelScale(daysUntil('2026-12-23', [0, 0, 1, 2, 3, 4, 5, 6, 7, 800]))
  assert.deepEqual([0, 1, 3, 5, 800].map(levelOf), [0, 1, 2, 3, 4])
})

test('the snake visits every cell once, moves one cell at a time and closes its loop', () => {
  for (const seed of ['2026-12-23', '2026-12-24', '2027-01-01']) {
    const cells = walk(54, 8, randomFrom(seed))
    assert.equal(new Set(cells.map(String)).size, 54 * 8)
    cells.forEach(([x, y], i) => {
      const [nextX, nextY] = cells[(i + 1) % cells.length]
      assert.equal(Math.abs(nextX - x) + Math.abs(nextY - y), 1)
    })
  }
})

test('the snake takes one route a day', () => {
  const route = (date) => String(walk(54, 8, randomFrom(date)))
  assert.equal(route('2026-12-23'), route('2026-12-23'))
  assert.notEqual(route('2026-12-23'), route('2026-12-24'))
})

test('the axis ends on a round number at or above the data', () => {
  assert.deepEqual([0, 1, 7, 209, 250, 822].map(roundUp), [1, 1, 10, 250, 250, 1000])
})

test('the line never leaves the range of the two days that it joins', () => {
  const counts = [0, 90, 4, 4, 120, 0]
  const curve = smooth(counts.map((count, i) => [i * 30, count]))
  const curves = [...curve.matchAll(/C([^C]+)/g)].map((match) => match[1].split(' ').map(Number))
  curves.forEach(([, firstY, , secondY], i) => {
    const [low, high] = [Math.min(counts[i], counts[i + 1]), Math.max(counts[i], counts[i + 1])]
    for (const y of [firstY, secondY]) assert.ok(y >= low && y <= high, `${y} leaves ${low} to ${high}`)
  })
})

test('the letters of the headline keep one structure from light to heavy', () => {
  const commands = (outline) => outline.replace(/[^a-z]/g, '')
  const numbers = (outline) => outline.match(/-?[\d.]+/g).join()
  for (const [word, letters] of Object.entries(HEADLINE.words)) {
    assert.equal(letters.length, word.length)
    for (const [, , light, heavy] of letters) {
      assert.equal(commands(light), commands(heavy), word)
      assert.equal(numbers(blendOutline(light, heavy, 0)), numbers(light))
      assert.equal(numbers(blendOutline(light, heavy, 1)), numbers(heavy))
    }
  }
})

test('the headline and the role read the same at both sizes', () => {
  for (const size of ['wide', 'narrow']) {
    const card = drawHero(null, { size, live: false })
    assert.match(card, /<title>Design with purpose, impact with vision\. Staff Design Engineer at FOX</)
  }
})

test('between two streaks the card holds up the longest one', () => {
  const days = daysUntil('2026-12-23', [0, 4, 4, 4, 0, 0])
  const card = drawStreak({ days, ...streaks(days) }, { size: 'wide', live: false })
  assert.match(card, /<title>3 days in a row on GitHub</)
})

test('text without an outline fails with the missing character', () => {
  assert.throws(() => measure('¿', 16), /no outline for "¿"/)
})

test('every card draws at both sizes, and a still card holds no motion', () => {
  const streaking = daysUntil(
    '2026-12-23',
    Array.from({ length: 800 }, (_, i) => 1 + ((i * 37) % 90)),
  )
  const endingWith = (...counts) => [
    ...streaking.slice(0, -counts.length),
    ...streaking.slice(-counts.length).map((day, i) => ({ ...day, count: counts[i] })),
  ]
  for (const days of [streaking, endingWith(0), endingWith(0, 0), endingWith(0, 3)]) {
    const data = { days, ...streaks(days) }
    for (const draw of [drawHero, drawTools, drawStreak, drawYear, drawSnake, drawActivity]) {
      for (const size of ['wide', 'narrow']) {
        const still = draw(data, { size, live: false })
        assert.match(draw(data, { size, live: true }), /animat/)
        assert.doesNotMatch(still, /repeatCount|@keyframes/)
        assert.doesNotMatch(still, /NaN|undefined|Infinity/)
      }
    }
  }
})
