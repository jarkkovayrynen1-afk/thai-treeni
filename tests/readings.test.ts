import { describe, expect, it } from 'vitest'
import { CONSONANTS } from '../src/data/consonants'
import { INTROS, READING_RULES, VOWEL_LESSONS } from '../src/data/lessons'
import { TONE_LESSONS } from '../src/data/toneLessons'
import { VOWELS } from '../src/data/vowels'
import { WORDS } from '../src/data/words'

// The learner cannot read Thai words yet, so every Thai WORD in explanatory text must be
// followed by its reading: "มา maa", "(น้ำ náam, vesi)". Single letters (ข ↔ ค), vowel
// forms with ◌ and letters marked as vowel parts ([อ]) are what is being taught and are fine.
const TEXTS: [where: string, text: string][] = [
  ...Object.entries(INTROS).flatMap(([id, i]) => [...i.paragraphs, i.classLine ?? ''].map((t): [string, string] => [id, t])),
  ...VOWEL_LESSONS.flatMap((l) => (l.intro ? l.intro.paragraphs.map((t): [string, string] => [l.id, t]) : [])),
  ...READING_RULES.flatMap((r) => [r.heading, ...r.paragraphs, ...r.words.map((w) => w.note)].filter(Boolean).map((t): [string, string] => ['ld-2', t])),
  ...TONE_LESSONS.flatMap((l) => l.pages.flatMap((p) => [p.heading, ...p.paragraphs, ...(p.after ?? []), ...(l.summary ?? [])]).map((t): [string, string] => [l.id, t])),
  ...VOWELS.flatMap((v) => [v.note, v.part, v.finalPart].filter(Boolean).map((t): [string, string] => [v.id, t!])),
  ...CONSONANTS.flatMap((c) => [c.usage, c.initialNote].filter(Boolean).map((t): [string, string] => [c.char, t!])),
]

const ROM = new Map([...WORDS.map((w) => [w.thai, w.rom] as const), ...CONSONANTS.map((c) => [c.name, c.nameRom] as const)])
/** Letter pairs, read as a sound rather than as a word: "ทร (s)". */
const PAIRS: Record<string, string> = { ทร: 's', สร: 's' }

/** Is this Latin token the reading of the Thai word — not just the next Finnish word? */
function isReading(thai: string, token: string): boolean {
  const known = ROM.get(thai) ?? PAIRS[thai]
  if (known) return token === known
  // Not in the lists: a reading shows itself by a tone accent, a syllable hyphen or a
  // Paiboon vowel letter. Finnish words have none of these.
  return /[̀́̂̌]/.test(token.normalize('NFD')) || /[-ɔɛəʉ]/.test(token)
}

/** Thai words without a reading after them. */
function unread(text: string): string[] {
  const missing: string[] = []
  for (const m of text.replace(/\[[^\]]*\]/g, '').matchAll(/([ก-๛◌]+)(?: \(?([^\s,.;:)=]+))?/g)) {
    const thai = m[1]
    // A vowel form, a single letter, or a single silenced letter (ว์).
    if (thai.includes('◌') || [...thai.replace('์', '')].length < 2) continue
    if (!isReading(thai, m[2] ?? '')) missing.push(thai)
  }
  return missing
}

describe('Thai words in explanations come with a reading', () => {
  it.each(TEXTS)('%s: %s', (_, text) => expect(unread(text)).toEqual([]))

  it('the check itself rejects missing and wrong readings', () => {
    expect(unread('esim. ขวด ja รถ rót')).toEqual(['ขวด'])
    expect(unread('sana มา mǎa')).toEqual(['มา']) // a reading with the wrong tone
    expect(unread('(น้ำ) ääntyy')).toEqual(['น้ำ'])
    expect(unread('รัฐบาล on hallitus')).toEqual(['รัฐบาล'])
    expect(unread('ข ↔ ค, ◌ั◌, ว์ on äänetön, น้ำ náam')).toEqual([])
  })
})
