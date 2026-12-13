import { beforeEach, describe, expect, it } from 'vitest'
import { taughtSkills, toneStageOf, wordSkills } from '../src/curriculum'
import { consonant } from '../src/data/consonants'
import { STAGE_OF_BRANCH, TONE_LESSONS, TONE_MARKS, TONES, type ToneStage } from '../src/data/toneLessons'
import type { ToneMark } from '../src/data/types'
import { WORDS } from '../src/data/words'
import { drillApplies, isCorrect, isReviewTurn, makeQuestion, stepAnswer, toneSteps, wordOf } from '../src/drills/questions'
import { deriveWord, firstConsonant } from '../src/engine/derivation'
import { parseRom } from '../src/engine/paiboon'
import { ALL_BRANCHES, computeTone, toneBranch } from '../src/engine/tone'
import { TONE_LONG_FI } from '../src/i18n/fi'
import { ALL_LESSONS, learnedItems, lessonMastered, lockedBy, nextReadingLesson, recordToneAnswer, resolvePool, TONE_PASS, tonePool, toneProgress, toneWordsOf } from '../src/progress'
import { getState, hydrate, initialState, recordTableOpen, setState, toggleVerified } from '../src/storage/store'

const rng = (() => {
  let s = 11
  return () => (s = (s * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32
})()
const stats = () => initialState().stats
const ids = ALL_LESSONS.map((l) => l.id)
const toneIds = TONE_LESSONS.map((l) => l.id)
const beforeTones = ids.filter((id) => !toneIds.includes(id as ToneStage))
/** Every letter, vowel and syllable lesson, and the first n tone lessons. */
const upTo = (n: number) => [...beforeTones, ...toneIds.slice(0, n)]
const RULES = TONE_LESSONS.flatMap((l) => l.pages.flatMap((p) => (p.rules ?? []).map((r) => ({ lesson: l, page: p, ...r }))))

describe('tone lessons', () => {
  it('teach every rule of the table, each in the lesson its words belong to', () => {
    expect(new Set(RULES.flatMap((r) => r.branches))).toEqual(new Set(ALL_BRANCHES))
    for (const r of RULES) for (const b of r.branches) expect([b, STAGE_OF_BRANCH[b]]).toEqual([b, r.lesson.id])
  })

  it.each(RULES)('$lesson.id: $when → $tone is right for every example', (r) => {
    expect(r.words.length).toBeGreaterThan(0)
    for (const t of r.words) {
      const w = wordOf(t)
      expect([t, toneBranch(w), computeTone(w)]).toEqual([t, r.branches[0], r.tone])
      // The words on the rule line say what the word really is.
      expect(w.cls).toBe(r.page.cls)
      if (/◌./.test(r.when)) expect(r.when).toBe(`◌${w.mark}`)
      else {
        expect(w.mark).toBe('')
        expect(r.when.startsWith(w.live === 'live' ? 'elävä' : 'kuollut')).toBe(true)
        if (r.when.includes('vokaali')) expect(r.when.includes('lyhyt')).toBe(w.len === 'short')
      }
    }
  })

  it('"same as" claims hold: the other class really gives the same tone', () => {
    for (const r of RULES.filter((x) => x.same)) {
      const other = r.same!.includes('korkeassa') ? 'high' : 'mid'
      for (const t of r.words) expect([t, computeTone({ ...wordOf(t), cls: other })]).toEqual([t, r.tone])
    }
  })

  it('every rule not marked as familiar is new: the middle class would give another tone', () => {
    for (const r of RULES.filter((x) => !x.same && x.page.cls !== 'mid')) {
      expect([r.when, computeTone({ ...wordOf(r.words[0]), cls: 'mid' }) === r.tone]).toEqual([r.when, false])
    }
  })

  it('introduce the five tones and four marks correctly', () => {
    expect(new Set(TONES.map((t) => t.tone)).size).toBe(5)
    for (const t of TONES) {
      expect([t.word, wordOf(t.word).tone]).toEqual([t.word, t.tone])
      expect([t.accent, parseRom(`m${t.accent}`).tone]).toEqual([t.accent, t.tone])
      expect(wordOf(t.word).mark).toBe('') // marks are taught one lesson later
    }
    expect(TONE_MARKS.map((m) => computeTone({ cls: 'mid', live: 'live', len: 'long', mark: m.mark }))).toEqual(['low', 'falling', 'high', 'rising'])
  })
})

describe('what decides the tone', () => {
  it.each(WORDS)('$thai: class comes from the first consonant', (w) => {
    expect(consonant(firstConsonant(w.thai)).cls).toBe(w.cls)
  })

  it.each(WORDS)('$thai: the steps asked are enough to give the tone, and none is idle', (w) => {
    const steps = toneSteps(w.thai, WORDS.map((x) => x.thai))
    const asked = steps.map((s) => s.id)
    expect(asked[0]).toBe('class')
    expect(asked.at(-1)).toBe('tone')
    // Anything NOT asked must not be able to change the answer.
    if (!asked.includes('live')) expect(computeTone({ ...w, live: 'live' })).toBe(computeTone({ ...w, live: 'dead' }))
    if (!asked.includes('len')) expect(computeTone({ ...w, len: 'short' })).toBe(computeTone({ ...w, len: 'long' }))
    // And what is asked must matter.
    if (asked.includes('len')) expect(computeTone({ ...w, len: 'short' })).not.toBe(computeTone({ ...w, len: 'long' }))
    for (const s of steps) expect((s.options as string[]).filter((o) => o === stepAnswer(w.thai, s.id))).toHaveLength(1)
  })

  it.each([
    ['ขา', 'ข = korkea luokka · ei merkkiä · elävä → nouseva tooni'],
    ['ข้าว', 'ข = korkea luokka · ◌้ → laskeva tooni'],
    ['ไก่', 'ก = keskiluokka · ◌่ → matala tooni'],
    ['นก', 'น = matala luokka · ei merkkiä · kuollut, lyhyt vokaali → korkea tooni'],
    ['มาก', 'ม = matala luokka · ei merkkiä · kuollut, pitkä vokaali → laskeva tooni'],
    ['ปาก', 'ป = keskiluokka · ei merkkiä · kuollut → matala tooni'],
    ['หมา', 'ห = korkea luokka · ei merkkiä · elävä → nouseva tooni'],
    ['อยู่', 'อ = keskiluokka · ◌่ → matala tooni'],
  ])('%s: %s', (t, line) => expect(deriveWord(wordOf(t)).line).toBe(line))

  it('derivations end in the checked tone for every word', () => {
    for (const w of WORDS) expect(deriveWord(w).line.endsWith(`→ ${TONE_LONG_FI[w.tone]}`)).toBe(true)
  })
})

describe('tone drills', () => {
  const ask = (drill: 'tone' | 'toneSteps', spec: string, done: string[], n = 400) => {
    const pool = resolvePool(spec, done, 'tone')
    const known = learnedItems(done, 'tone')
    const review = spec.startsWith('lesson:') ? known.filter((t) => !pool.includes(t)) : []
    return Array.from({ length: n }, (_, i) => makeQuestion(drill, { pool, known, review: isReviewTurn(i) ? review : [], stats: stats(), recent: [], rng }))
  }

  it('stay closed until the live/dead rule and enough words are known', () => {
    expect(tonePool([])).toEqual([])
    expect(tonePool(['t-1'])).toEqual([])
    expect(tonePool(beforeTones)).toEqual([])
    expect(nextReadingLesson(['mid-1'], 'tone')?.id).toBe('ld-1')
    expect(nextReadingLesson(['mid-1', 'ld-1'], 'tone')?.id).toBe('mid-2')
    expect(drillApplies('tone', [], [])).toBe(false)
  })

  it.each(toneIds.map((id, i) => [id, i + 1] as const))('%s: only taught rules, mostly its own, balanced over tones', (id, n) => {
    const done = upTo(n)
    const taught = taughtSkills(done)
    const questions = [...ask('tone', `lesson:${id}`, done), ...ask('toneSteps', `lesson:${id}`, done)]
    let own = 0
    const tones = new Map<string, number>()
    for (const q of questions) {
      if (q.kind !== 'tone' && q.kind !== 'toneSteps') throw new Error(q.kind)
      const w = wordOf(q.word)
      const stage = toneStageOf(w)
      expect(taught.has(`tone:${stage}`)).toBe(true)
      for (const s of wordSkills(w)) expect([w.thai, s, taught.has(s)]).toEqual([w.thai, s, true])
      if (stage === id) own++
      tones.set(w.tone, (tones.get(w.tone) ?? 0) + 1)
      if (q.kind === 'tone') {
        expect(q.options).toContain(w.tone)
        expect(q.options.filter((o) => isCorrect(q, o))).toEqual([w.tone])
      } else {
        const right = q.steps.map((s) => stepAnswer(q.word, s.id))
        expect(isCorrect(q, right)).toBe(true)
        expect(isCorrect(q, [...right.slice(0, -1), 'x'])).toBe(false)
        for (const s of q.steps) expect(s.options.length).toBeGreaterThanOrEqual(2)
      }
    }
    expect(own / questions.length).toBe(n === 1 ? 1 : 0.8)
    // Guessing one tone every time must not pass the lesson.
    expect(Math.max(...tones.values()) / questions.length).toBeLessThan(0.65)
  })

  it('a round without mistakes always opens the next lesson', () => {
    expect(Array.from({ length: 20 }, (_, i) => i).filter((i) => !isReviewTurn(i)).length).toBe(TONE_PASS.right)
  })

  it('offers only tones that taught rules can give: two at first, then all five', () => {
    const options = (n: number) => {
      const q = ask('tone', 'done', upTo(n), 1)[0]
      return q.kind === 'tone' ? q.options : []
    }
    expect(options(1)).toEqual(['mid', 'low'])
    expect(options(2)).toEqual(['mid', 'low', 'falling', 'high', 'rising'])
  })

  it('asks the class only once there is more than one to choose from', () => {
    const ids = (n: number) => new Set(ask('toneSteps', 'done', upTo(n)).flatMap((q) => (q.kind === 'toneSteps' ? q.steps.map((s) => s.id) : [])))
    expect(ids(1)).toEqual(new Set(['live', 'tone']))
    expect(ids(3).has('class')).toBe(true)
    expect(ids(3).has('len')).toBe(false) // vowel length decides nothing before the low class
    expect(ids(4).has('len')).toBe(true)
  })

  it('asks rare marks less than common rules', () => {
    const marks = ask('tone', 'done', upTo(2), 2000).map((q) => (q.kind === 'tone' ? wordOf(q.word).mark : ''))
    const count = (m: ToneMark) => marks.filter((x) => x === m).length
    expect(count('๊')).toBeLessThan(count('้') * 0.6)
    expect(count('๋')).toBeLessThan(count('่') * 0.6)
  })
})

describe('opening tone lessons one at a time', () => {
  beforeEach(() => setState(() => initialState()))
  const lesson = (id: string) => ALL_LESSONS.find((l) => l.id === id)!
  const answer = (id: ToneStage, results: string) => {
    for (const r of results) recordToneAnswer(wordOf(toneWordsOf(id)[0]), r === '1')
  }

  it('the first needs the live/dead lesson, the next ones the previous tone lesson', () => {
    expect(lockedBy(lesson('t-1'), getState())?.id).toBe('ld-1')
    expect(lockedBy(lesson('t-1'), { lessonsDone: ['ld-1'], tonesPassed: [] })).toBeUndefined()
    expect(lockedBy(lesson('t-2'), { lessonsDone: ['ld-1', 't-1'], tonesPassed: [] })?.id).toBe('t-1')
    expect(lockedBy(lesson('v-3'), getState())).toBeUndefined()
  })

  it(`opens at ${TONE_PASS.right} right of the latest ${TONE_PASS.answers}, and stays open`, () => {
    answer('t-1', '0'.repeat(30) + '1'.repeat(TONE_PASS.right - 1))
    expect(lockedBy(lesson('t-2'), getState())?.id).toBe('t-1')
    expect(toneProgress(getState().toneLog, 't-1')).toEqual({ n: TONE_PASS.answers, ok: TONE_PASS.right - 1 })
    answer('t-1', '1')
    expect(lockedBy(lesson('t-2'), getState())).toBeUndefined()
    expect(lessonMastered(getState(), lesson('t-1'))).toBe(true)
    answer('t-1', '0'.repeat(20))
    expect(lockedBy(lesson('t-2'), getState())).toBeUndefined()
    expect(lockedBy(lesson('t-3'), getState())?.id).toBe('t-2')
  })
})

describe('storage', () => {
  beforeEach(() => setState(() => initialState()))

  it('older saves gain the tone fields and keep their progress', () => {
    const { toneLog: _l, tonesPassed: _p, ...old } = initialState()
    const { tone: _t, toneSteps: _s, ...oldStats } = old.stats
    const { colorInToneQuestions: _c, ...oldSettings } = old.settings
    const s = hydrate({ ...old, lessonsDone: ['mid-1', 'ld-2'], stats: oldStats, settings: { ...oldSettings, seconds: 8 } })
    expect(s.lessonsDone).toEqual(['mid-1', 'ld-2'])
    expect(s.settings).toEqual({ ...initialState().settings, seconds: 8 })
    expect([s.toneLog, s.tonesPassed, s.stats.tone, s.stats.toneSteps]).toEqual([{}, [], {}, {}])
  })

  it('counts table openings, but not the same look twice', () => {
    recordTableOpen()
    recordTableOpen()
    expect(getState().tableOpens).toHaveLength(1)
    setState((s) => ({ ...s, tableOpens: [Date.now() - 60_000] }))
    recordTableOpen()
    expect(getState().tableOpens).toHaveLength(2)
  })

  it('ticks words as checked and back', () => {
    toggleVerified('มา')
    expect(getState().verified).toEqual(['มา'])
    toggleVerified('มา')
    expect(getState().verified).toEqual([])
  })
})
