import { describe, expect, it } from 'vitest'
import { consonant, CONSONANTS, spokenName } from '../src/data/consonants'
import { WORDS } from '../src/data/words'
import { ALSO_RIGHT, makeQuestion, type Stats } from '../src/drills/questions'
import { knownSyllables, rolesFor, syllableRoles } from '../src/engine/roles'
import { pickThaiVoice } from '../src/speech/speak'

const stats = (): Stats => ({ class: {}, initial: {}, final: {}, sound: {}, vowelSound: {}, vowelLength: {}, liveDead: {} })
const rng = (() => {
  let s = 11
  return () => (s = (s * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32
})()

describe('spoken letter names', () => {
  it.each(CONSONANTS)('$char → said once, as pronounced', (c) => {
    const text = spokenName(c)
    expect(text).toBeTruthy()
    // Silent letters, ฤ and the obsolete letters trip speech engines: respelled away.
    expect(text).not.toMatch(/[์ฤฃฅ]/)
    // It starts with a letter of the same sound and class, read with ɔɔ ("กอ").
    const [syllable] = text.split(' ')
    const first = consonant([...syllable][0])
    expect(syllable.endsWith('อ')).toBe(true)
    expect([first.initial, first.cls]).toEqual([c.initial, c.cls])
    expect(text.split(' ')).toHaveLength(2)
  })
})

describe('Thai voice choice', () => {
  const v = (name: string, lang = 'th-TH') => ({ name, lang }) as SpeechSynthesisVoice
  it('prefers Microsoft neural voices, then Microsoft, then Google', () => {
    expect(pickThaiVoice([v('Google ภาษาไทย'), v('Microsoft Pattara - Thai'), v('Microsoft Premwadee Online (Natural) - Thai')])?.name).toMatch(/Natural/)
    expect(pickThaiVoice([v('Google ภาษาไทย'), v('Microsoft Pattara - Thai')])?.name).toMatch(/Microsoft/)
    expect(pickThaiVoice([v('English', 'en-US')])).toBeNull()
    expect(pickThaiVoice([v('Thai voice', 'th_TH')])?.name).toBe('Thai voice')
  })
})

describe('letter roles in words', () => {
  it.each(knownSyllables())('%s has roles', (t) => {
    const roles = syllableRoles(t)
    const chars = [...t]
    roles.forEach((r, i) => {
      if (r === 'vowel') expect('อวย').toContain(chars[i])
    })
    expect(roles.filter((r) => r === 'consonant').length).toBeGreaterThanOrEqual(1)
  })

  const roleOf = (t: string) => syllableRoles(t).map((r) => r[0]).join('')
  it.each([
    ['มือ', 'cov'], // ม consonant, ◌ื other, อ vowel part
    ['ออก', 'cvc'],
    ['ตัว', 'cov'],
    ['เมีย', 'ocov'],
    ['หมา', 'sco'], // silent ห
    ['อยาก', 'scoc'], // อ นำ
    ['ยักษ์', 'cocso'], // ษ under ์ is silent
    ['ทราย', 'ccoc'], // ทร spells s together: neither letter is merely silent
    ['สร้าง', 'csooc'], // here the ร is silent
    ['ขวา', 'cco'], // ว in a cluster is a consonant
    ['ขวด', 'cvc'], // medial ว is the vowel
    ['เดี๋ยว', 'ocoovc'],
  ])('%s → %s', (t, expected) => expect(roleOf(t)).toBe(expected))

  it('gives every ห นำ / อ นำ word a silent leader', () => {
    for (const w of WORDS.filter((x) => x.leader)) expect(rolesFor(w.thai)?.[w.thai.startsWith('เ') || w.thai.startsWith('ใ') || w.thai.startsWith('ไ') ? 1 : 0]).toBe('silent')
  })
})

describe('questions never mark a right answer wrong', () => {
  const pool = CONSONANTS.map((c) => c.char)
  it('do not offer a sound the letter really has elsewhere as a wrong option', () => {
    for (const [letter, sounds] of Object.entries(ALSO_RIGHT)) {
      for (let i = 0; i < 200; i++) {
        const q = makeQuestion('initial', { pool: [letter, ...pool.filter((l) => l !== letter).slice(0, 10)], stats: stats(), recent: pool.filter((l) => l !== letter), rng })
        if (q.kind !== 'initial' || q.letter !== letter) continue
        for (const s of sounds) expect(q.options).not.toContain(s)
      }
    }
  })

  it('do not list such letters in sound questions', () => {
    for (let i = 0; i < 500; i++) {
      const q = makeQuestion('sound', { pool, stats: stats(), recent: [], rng })
      if (q.kind !== 'sound') continue
      for (const l of q.options) if (!q.correct.includes(l)) expect(ALSO_RIGHT[l] ?? []).not.toContain(q.sound)
    }
  })
})
