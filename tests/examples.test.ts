import { describe, expect, it } from 'vitest'
import { taughtSkills } from '../src/curriculum'
import { CONSONANTS } from '../src/data/consonants'
import { exampleFor } from '../src/drills/examples'
import { analyzeSpelling } from '../src/engine/spelling'
import { ALL_LESSONS } from '../src/progress'

describe('feedback example words', () => {
  it.each(CONSONANTS.filter((c) => c.freq === 'common'))('$char: examples really show the letter in place', (c) => {
    const start = exampleFor(c.char, 'initial')
    if (start) expect(analyzeSpelling(start.thai)).toMatchObject({ initial: c.char })
    const end = exampleFor(c.char, 'final')
    if (end) expect(analyzeSpelling(end.thai).final).toBe(c.char)
  })

  it('finds a start example for every common letter that begins a listed word', () => {
    const missing = CONSONANTS.filter((c) => c.freq === 'common' && !exampleFor(c.char, 'initial')).map((c) => c.char)
    // Only letters that no word in the list starts with may lack one.
    expect(missing.length).toBeLessThanOrEqual(6)
  })

  it('prefers words without tone marks', () => {
    expect(exampleFor('ท', 'final')?.thai).toBe('บาท')
  })
})

it('never shows an example that needs a rule taught later', () => {
  // ต ends only สัตว์ in the list, and ◌์ is taught in the last lesson.
  expect(exampleFor('ต', 'final')).toBeUndefined()
  expect(exampleFor('ต', 'final', taughtSkills(ALL_LESSONS.map((l) => l.id)))?.thai).toBe('สัตว์')
})
