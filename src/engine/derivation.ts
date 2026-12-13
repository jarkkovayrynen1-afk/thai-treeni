import { CONSONANT_BY_CHAR } from '../data/consonants'
import type { Tone, Word } from '../data/types'
import { CLASS_LONG_FI, LEN_FI, LIVE_FI, TONE_LONG_FI } from '../i18n/fi'
import { computeTone, lengthMatters } from './tone'

export interface Derivation {
  /** The letter that decides the class: always the syllable's first consonant. */
  letter: string
  /** True when that letter is written but not pronounced (ห in หมา, อ in อยู่). */
  silent: boolean
  /** What matters after the class: "◌้", or "ei merkkiä" and "elävä" / "kuollut, lyhyt vokaali". */
  facts: string[]
  tone: Tone
  /** One line: "ข = korkea luokka · ei merkkiä · elävä → nouseva tooni". */
  line: string
}

/** The first consonant written in a syllable. It decides the class, pronounced or not. */
export const firstConsonant = (thai: string): string => [...thai].find((ch) => CONSONANT_BY_CHAR.has(ch))!

/** How a word gets its tone, with only the facts that matter: a tone mark makes live/dead irrelevant. */
export function deriveWord(word: Word): Derivation {
  const letter = firstConsonant(word.thai)
  const facts = word.mark
    ? [`◌${word.mark}`]
    : ['ei merkkiä', LIVE_FI[word.live] + (lengthMatters(word) ? `, ${LEN_FI[word.len]} vokaali` : '')]
  const tone = computeTone(word)
  return {
    letter,
    silent: !!word.leader,
    facts,
    tone,
    line: `${letter} = ${CLASS_LONG_FI[word.cls]} · ${facts.join(' · ')} → ${TONE_LONG_FI[tone]}`,
  }
}
