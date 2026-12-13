import { describe, expect, it } from 'vitest'
import { CONSONANTS } from '../src/data/consonants'
import { INTROS, READING_RULES, VOWEL_LESSONS } from '../src/data/lessons'
import { VOWELS } from '../src/data/vowels'

// The learner cannot read Thai words yet, so every Thai WORD in explanatory text must be
// followed by its reading: "มา maa", "(น้ำ náam, vesi)". Single letters (ข ↔ ค), vowel
// forms with ◌ and letters marked as vowel parts ([อ]) are what is being taught and are fine.
const TEXTS: [where: string, text: string][] = [
  ...Object.entries(INTROS).flatMap(([id, i]) => [...i.paragraphs, i.classLine ?? ''].map((t): [string, string] => [id, t])),
  ...VOWEL_LESSONS.flatMap((l) => (l.intro ? l.intro.paragraphs.map((t): [string, string] => [l.id, t]) : [])),
  ...READING_RULES.flatMap((r) => [r.heading, ...r.paragraphs, ...r.words.map((w) => w.note)].filter(Boolean).map((t): [string, string] => ['ld-2', t])),
  ...VOWELS.flatMap((v) => [v.note, v.part, v.finalPart].filter(Boolean).map((t): [string, string] => [v.id, t!])),
  ...CONSONANTS.flatMap((c) => [c.usage, c.initialNote].filter(Boolean).map((t): [string, string] => [c.char, t!])),
]

/** Thai words without a reading after them. */
function unread(text: string): string[] {
  const runs = text.replace(/\[[^\]]*\]/g, '').matchAll(/[\u0E01-\u0E5B\u25CC]+(?=([^\u0E01-\u0E5B\u25CC]*))/g)
  const missing: string[] = []
  for (const m of runs) {
    if (m[0].includes('\u25CC') || [...m[0]].length < 2) continue // a vowel form or a single letter
    const after = m[1]
    // A reading is Latin letters (Paiboon may use ɔ ɛ ə ʉ and tone accents) right after,
    // optionally inside an opening parenthesis.
    if (!/^ \(?[a-zɔɛəʉàáâǎèéêěìíîǐòóôǒùúûǔ]/i.test(after.normalize('NFC'))) missing.push(m[0])
  }
  return missing
}

describe('Thai words in explanations come with a reading', () => {
  it.each(TEXTS)('%s: %s', (_, text) => expect(unread(text)).toEqual([]))
})
