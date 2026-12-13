import { describe, expect, it } from 'vitest'
import { taughtSkills, toneStageOf, vowelFormOf, wordSkills } from '../src/curriculum'
import { CONSONANT_BY_CHAR, consonant } from '../src/data/consonants'
import { MNEMONIC, READING_RULES } from '../src/data/lessons'
import { VOWEL_FORMS, vowelForm } from '../src/data/vowels'
import { WORDS } from '../src/data/words'
import { drillApplies, isCorrect, isReviewTurn, makeQuestion, wordOf, type Question, type Stats } from '../src/drills/questions'
import { parseRom } from '../src/engine/paiboon'
import { analyzeSpelling, toneFromSpelling } from '../src/engine/spelling'
import { ALL_LESSONS, FAMILY_DRILLS, learnedForms, learnedItems, learnedLetters, resolvePool, wordPool, type Family } from '../src/progress'
import { initialState } from '../src/storage/store'

const stats = (): Stats => initialState().stats
const rng = (() => {
  let s = 5
  return () => (s = (s * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32
})()
const ids = ALL_LESSONS.map((l) => l.id)

// Learners may open lessons in any order: the normal path, each lesson alone, and
// hundreds of random selections.
const STAGES: string[][] = [
  ...ids.map((_, i) => ids.slice(0, i + 1)),
  ...ids.map((id) => [id]),
  ...Array.from({ length: 400 }, () => {
    const share = rng()
    return ids.filter(() => rng() < share)
  }),
]

/** Everything in the question that has NOT been taught at this stage. */
function untaught(q: Question, done: string[]): string[] {
  const letters = learnedLetters(done)
  const forms = learnedForms(done)
  const missing: string[] = []
  const need = (ok: boolean, what: string) => ok || missing.push(what)
  switch (q.kind) {
    case 'class':
      need(letters.includes(q.letter), q.letter)
      for (const o of q.options) need(letters.some((l) => consonant(l).cls === o), `class ${o}`)
      break
    case 'initial':
      need(letters.includes(q.letter), q.letter)
      for (const o of q.options) need(letters.some((l) => consonant(l).initial === o), `sound ${o}`)
      break
    case 'final':
      need(letters.includes(q.letter), q.letter)
      for (const o of q.options) need(letters.some((l) => consonant(l).final === o), `final ${o}`)
      break
    case 'sound':
      for (const o of q.options) need(letters.includes(o), o)
      break
    case 'vowelSound':
      need(forms.includes(q.form), q.form)
      for (const o of q.options) need(forms.some((f) => vowelForm(f).vowel.rom === o), `vowel ${o}`)
      break
    case 'vowelLength':
      need(forms.includes(q.form), q.form)
      break
    case 'liveDead': {
      const taught = taughtSkills(done)
      for (const s of wordSkills(wordOf(q.word))) need(taught.has(s), `${q.word}: ${s}`)
      // Checked again straight from the spelling, not through the skill list.
      need(done.includes('ld-1'), 'the live/dead rule')
      if (q.word.includes('์')) need(done.includes('ld-2'), `${q.word}: silenced letter`)
      for (const ch of q.word) if (CONSONANT_BY_CHAR.has(ch) && !'อวย'.includes(ch)) need(letters.includes(ch), `${q.word}: ${ch}`)
      break
    }
    case 'tone':
    case 'toneSteps': {
      const taught = taughtSkills(done)
      const word = wordOf(q.word)
      for (const s of wordSkills(word)) need(taught.has(s), `${q.word}: ${s}`)
      need(done.includes(toneStageOf(word)), `${q.word}: rule of ${toneStageOf(word)}`)
      need(done.includes('ld-1'), 'the live/dead rule')
      if (/[่-๋]/.test(q.word)) need(['t-2', 't-3', 't-5', 't-6'].some((t) => done.includes(t)), `${q.word}: tone mark`)
      // Every tone and class offered can come out of a rule already taught.
      const words = learnedItems(done, 'tone').map(wordOf)
      for (const o of q.kind === 'tone' ? q.options : q.steps.at(-1)!.options) need(words.some((w) => w.tone === o), `tone ${o}`)
      if (q.kind === 'toneSteps' && q.steps[0].id === 'class') for (const o of q.steps[0].options) need(words.some((w) => w.cls === o), `class ${o}`)
    }
  }
  return missing
}

describe('drills only ask what has been taught', () => {
  it('at every stage, in every drill, for the question and all its answer options', () => {
    const problems = new Set<string>()
    let asked = 0
    for (const done of STAGES) {
      for (const family of ['consonant', 'vowel', 'syllable', 'tone'] as Family[]) {
        const known = learnedItems(done, family)
        const specs = ['done', ...ALL_LESSONS.filter((l) => l.family === family && done.includes(l.id)).map((l) => `lesson:${l.id}`)]
        for (const spec of specs) {
          const pool = resolvePool(spec, done, family)
          for (const drill of FAMILY_DRILLS[family]) {
            if (!drillApplies(drill, pool, known)) continue
            for (let i = 0; i < 6; i++) {
              const review = isReviewTurn(i) && spec.startsWith('lesson:') ? known.filter((t) => !pool.includes(t)) : []
              const q = makeQuestion(drill, { pool, known, review, stats: stats(), recent: [], rng })
              asked++
              for (const m of untaught(q, done)) problems.add(`${drill}: ${m}`)
              if ('options' in q && q.kind !== 'sound') {
                // Exactly one right answer, and something to choose between.
                if (q.options.filter((o) => isCorrect(q, o)).length !== 1) problems.add(`${drill}: not one right answer`)
                if (q.options.length < 2) problems.add(`${drill}: nothing to choose between`)
              }
            }
          }
        }
      }
    }
    expect([...problems]).toEqual([])
    expect(asked).toBeGreaterThan(20000)
  })

  it('keeps the syllable drill closed until there are words the learner can read', () => {
    expect(wordPool([])).toEqual([])
    expect(wordPool(['ld-1'])).toEqual([])
    expect(wordPool(['mid-1', 'ld-1'])).toEqual([])
    const everything = wordPool(ids)
    expect(everything).toContain('สัตว์')
    expect(wordPool(ids.filter((id) => id !== 'ld-2'))).not.toContain('สัตว์')
    expect(everything.length).toBeGreaterThan(200)
  })
})

describe('lesson content', () => {
  it('vowel examples need no reading rule that is taught later', () => {
    const hard = VOWEL_FORMS.flatMap((f) => f.examples.map((t) => [f.id, t, wordSkills(wordOf(t)).filter((s) => !s.startsWith('letter:') && !s.startsWith('vowel:'))] as const))
    expect(hard.filter(([, , rules]) => rules.length)).toEqual([])
  })

  it.each([MNEMONIC.mid, MNEMONIC.high])('mnemonic reading matches its spelling: $thai', (m) => {
    const words = m.thai.split(' ')
    const readings = m.rom.split(' ')
    expect(readings).toHaveLength(words.length)
    words.forEach((w, i) => {
      const rom = parseRom(readings[i])
      expect([w, rom.tone, rom.coda]).toEqual([w, toneFromSpelling(w), analyzeSpelling(w).coda])
    })
  })
})

describe('what words require', () => {
  it('every rule a word needs is taught by some lesson', () => {
    const all = taughtSkills(ids)
    const missing = new Set(WORDS.flatMap((w) => wordSkills(w).filter((s) => !all.has(s))))
    // Words spoken longer or shorter than written are not explained yet, so never drilled.
    expect([...missing]).toEqual(['odd-length'])
  })

  it.each(WORDS)('$thai: written vowel matches its pronunciation', (w) => {
    const quality = (rom: string) => [...rom].filter((ch, i, a) => ch !== a[i - 1]).join('')
    const v = vowelForm(vowelFormOf(w.thai)).vowel
    const spoken = quality(parseRom(w.rom).nucleus)
    expect(spoken).toBe(v.kind === 'special' ? 'a' : quality(v.rom))
  })

  it.each(READING_RULES.flatMap((r) => r.words.map((x) => x.thai)))('%s in the reading lesson is a checked word', (t) => {
    expect(WORDS.some((w) => w.thai === t)).toBe(true)
  })
})
