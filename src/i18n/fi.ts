import type { DrillParam } from '../storage/store'
import type { ConsonantClass, FinalSound, Liveness, LowKind, Tone, VowelLength } from '../data/types'

export const CLASS_FI: Record<ConsonantClass, string> = { mid: 'keski', high: 'korkea', low: 'matala' }
/** Classes and tones share names (korkea, matala, keski), so wherever both appear these full names are used. */
export const CLASS_LONG_FI: Record<ConsonantClass, string> = { mid: 'keskiluokka', high: 'korkea luokka', low: 'matala luokka' }
export const CLASS_SHAPE: Record<ConsonantClass, string> = { mid: '●', high: '▲', low: '▼' }
export const LOW_KIND_FI: Record<LowKind, string> = { paired: 'pari', sonorant: 'yksinäinen' }
export const LOW_KIND_THAI: Record<LowKind, string> = { paired: 'อักษรคู่', sonorant: 'อักษรเดี่ยว' }

export const TONE_FI: Record<Tone, string> = { mid: 'keski', low: 'matala', falling: 'laskeva', high: 'korkea', rising: 'nouseva' }
export const TONE_LONG_FI: Record<Tone, string> = { mid: 'keskitooni', low: 'matala tooni', falling: 'laskeva tooni', high: 'korkea tooni', rising: 'nouseva tooni' }
/** Order used for the tone buttons: no mark, then the tones of marks 1–4 in the middle class. */
export const TONE_ORDER: Tone[] = ['mid', 'low', 'falling', 'high', 'rising']

export const LIVE_FI: Record<Liveness, string> = { live: 'elävä', dead: 'kuollut' }
export const LEN_FI: Record<VowelLength, string> = { short: 'lyhyt', long: 'pitkä' }

export const FINAL_LABEL: Record<FinalSound, string> = {
  k: '-k',
  t: '-t',
  p: '-p',
  ng: '-ng',
  n: '-n',
  m: '-m',
  y: '-i',
  w: '-o / -u',
}

export const DRILL_FI: Record<DrillParam, string> = {
  class: 'Kirjain → luokka',
  initial: 'Kirjain → alkuäänne',
  final: 'Kirjain → loppuäänne',
  sound: 'Äänne → kirjaimet',
  mix: 'Sekoitus',
  vowelSound: 'Vokaali → äänne',
  vowelLength: 'Lyhyt vai pitkä?',
  vmix: 'Vokaalit sekaisin',
  liveDead: 'Elävä vai kuollut?',
  toneSteps: 'Tooni vaihe vaiheelta',
  tone: 'Sana → tooni',
}

export const initialLabel = (sound: string): string => (sound === '' ? 'äänetön' : sound)
