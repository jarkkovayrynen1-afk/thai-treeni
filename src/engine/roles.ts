import { CONSONANTS, isConsonant } from '../data/consonants'
import { MNEMONIC } from '../data/lessons'
import { WORDS } from '../data/words'
import { analyzeSpelling } from './spelling'

/**
 * What each written character does in a syllable:
 * - consonant: pronounced consonant (coloured by class)
 * - silent: written but not pronounced — the leading ห/อ (ห นำ, อ นำ), a letter under ์,
 *   or the ร in สร/จร/ศร. Not ทร: there both letters together spell one sound, s
 * - vowel: อ ว ย acting as part of a vowel (มือ, ตัว, เมีย)
 * - other: vowel signs and tone marks
 */
export type CharRole = 'consonant' | 'silent' | 'vowel' | 'other'

const SILENT_R_AFTER = 'สศจ'

export function syllableRoles(thai: string): CharRole[] {
  const chars = [...thai]
  const a = analyzeSpelling(thai)
  const roles: CharRole[] = chars.map(() => 'other')
  const consonants = chars.map((ch, i) => (isConsonant(ch) ? i : -1)).filter((i) => i >= 0)
  const killed = (i: number) => chars[i + 1] === '์' || (/[ิุ]/.test(chars[i + 1] ?? '') && chars[i + 2] === '์')

  let k = 0
  if (a.leader) roles[consonants[k++]] = 'silent'
  roles[consonants[k++]] = 'consonant' // initial
  if (a.cluster) roles[consonants[k++]] = a.cluster === 'ร' && SILENT_R_AFTER.includes(a.initial) ? 'silent' : 'consonant'
  const pronounced = consonants.filter((i) => !killed(i))
  if (a.final) roles[pronounced[pronounced.length - 1]] = 'consonant'
  for (const i of consonants.slice(k)) {
    if (killed(i)) roles[i] = 'silent'
    else if (roles[i] === 'other') roles[i] = 'อวย'.includes(chars[i]) ? 'vowel' : 'consonant'
  }
  return roles
}

/** Syllables whose letters are shown with roles: every word the app teaches with. */
const KNOWN = new Set<string>([
  ...WORDS.map((w) => w.thai),
  ...CONSONANTS.filter((c) => !c.nameRom.includes('-')).map((c) => c.name),
  ...MNEMONIC.mid.thai.split(' '),
  ...MNEMONIC.high.thai.split(' '),
])

const cache = new Map<string, CharRole[] | null>()

/** Roles for a known one-syllable word, or null (then letters are simply coloured). */
export function rolesFor(token: string): CharRole[] | null {
  if (!KNOWN.has(token)) return null
  if (!cache.has(token)) cache.set(token, syllableRoles(token))
  return cache.get(token)!
}

export const knownSyllables = (): string[] => [...KNOWN]
