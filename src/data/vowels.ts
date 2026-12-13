import type { VowelLength } from './types'

/**
 * Placeholder for the consonant position in vowel forms. The dotted circle is the
 * Unicode convention: fonts position Thai marks on it correctly, whereas a dash comes
 * from another font and leaves the marks misplaced.
 */
export const SLOT = '◌'

export interface Vowel {
  id: string
  /** Form with SLOT where the consonant goes, e.g. "เ◌ีย". */
  form: string
  /** Form when a final consonant follows, if it changes (◌ะ → ◌ั◌). */
  withFinal?: string
  /** Paiboon sound. */
  rom: string
  len: VowelLength
  /** id of the short/long partner. */
  pair?: string
  kind: 'basic' | 'diphthong' | 'special'
  note?: string
  /** Words from the word list written with `form`. */
  examples: string[]
  /** Words from the word list written with `withFinal`. */
  finalExamples?: string[]
  /** Explains a letter (อ, ว, ย) that is part of the vowel, not a consonant. */
  part?: string
  /** The same for the before-a-final form. */
  finalPart?: string
}

type Spec = Omit<Vowel, 'len' | 'pair'>

const pair = (short: Spec, long: Spec): Vowel[] => [
  { ...short, len: 'short', pair: long.id },
  { ...long, len: 'long', pair: short.id },
]

const O_PART = '[อ] on tässä osa vokaalia eikä konsonantti อ (ɔɔ àang) – sitä ei lausuta erikseen.'
const W_PART = '[ว] on tässä osa vokaalia eikä w-äänne.'
const Y_PART = '[ย] on tässä osa vokaalia eikä y-äänne.'

export const VOWELS: Vowel[] = [
  ...pair(
    { id: 'a', form: '◌ะ', withFinal: '◌ั◌', rom: 'a', kind: 'basic', examples: ['จะ', 'นะ', 'คะ'], finalExamples: ['จับ', 'รัก', 'วัน'] },
    { id: 'aa', form: '◌า', rom: 'aa', kind: 'basic', examples: ['ตา', 'มา', 'จาน'] },
  ),
  ...pair({ id: 'i', form: '◌ิ', rom: 'i', kind: 'basic', examples: ['กิน', 'คิด', 'ผิด'] }, { id: 'ii', form: '◌ี', rom: 'ii', kind: 'basic', examples: ['ดี', 'ปี', 'มีด'] }),
  ...pair(
    { id: 'ʉ', form: '◌ึ', rom: 'ʉ', kind: 'basic', note: 'Kuin i, mutta kieli taaempana suussa. Huulet pysyvät levällään.', examples: ['ดึก', 'ลึก'] },
    {
      id: 'ʉʉ',
      form: '◌ือ',
      withFinal: '◌ื◌',
      rom: 'ʉʉ',
      kind: 'basic',
      examples: ['มือ', 'คือ', 'ถือ'],
      finalExamples: ['ลืม', 'ยืน', 'พืช'],
      part: `${O_PART} Kun perään tulee loppukonsonantti, [อ] jää pois: มือ mʉʉ mutta ลืม lʉʉm.`,
      finalPart: 'Loppukonsonantin kanssa vokaalin [อ] jää pois – jäljelle jää vain ◌ื.',
    },
  ),
  ...pair({ id: 'u', form: '◌ุ', rom: 'u', kind: 'basic', examples: ['ทุก', 'สุข', 'คุณ'] }, { id: 'uu', form: '◌ู', rom: 'uu', kind: 'basic', examples: ['ดู', 'หู', 'ลูก'] }),
  ...pair(
    { id: 'e', form: 'เ◌ะ', withFinal: 'เ◌็◌', rom: 'e', kind: 'basic', examples: ['เตะ'], finalExamples: ['เด็ก', 'เจ็ด', 'เล็ก'] },
    { id: 'ee', form: 'เ◌', rom: 'ee', kind: 'basic', examples: ['เลข', 'เพศ', 'เทพ'] },
  ),
  ...pair(
    { id: 'ɛ', form: 'แ◌ะ', withFinal: 'แ◌็◌', rom: 'ɛ', kind: 'basic', note: 'Kuin suomen ä.', examples: ['แพะ'], finalExamples: ['แข็ง'] },
    { id: 'ɛɛ', form: 'แ◌', rom: 'ɛɛ', kind: 'basic', note: 'Kuin suomen ää.', examples: ['แมว', 'แปด', 'แขก'] },
  ),
  ...pair(
    { id: 'o', form: 'โ◌ะ', withFinal: '◌◌', rom: 'o', kind: 'basic', note: 'Loppukonsonantin kanssa vokaalimerkki jää pois kokonaan.', examples: ['โต๊ะ'], finalExamples: ['คน', 'นก', 'รถ'] },
    { id: 'oo', form: 'โ◌', rom: 'oo', kind: 'basic', examples: ['โชค', 'โรค', 'โลก'] },
  ),
  ...pair(
    { id: 'ɔ', form: 'เ◌าะ', rom: 'ɔ', kind: 'basic', note: 'Avoin o, kuin englannin ”law” lyhyesti.', examples: ['เกาะ', 'เคาะ', 'เงาะ'] },
    { id: 'ɔɔ', form: '◌อ', withFinal: '◌อ◌', rom: 'ɔɔ', kind: 'basic', note: 'Avoin pitkä o, kuin englannin ”law”.', examples: ['ขอ', 'พอ', 'คอ'], finalExamples: ['นอน', 'บอก', 'ชอบ'], part: O_PART, finalPart: `${O_PART} Se pysyy mukana myös loppukonsonantin kanssa.` },
  ),
  ...pair(
    { id: 'ə', form: 'เ◌อะ', rom: 'ə', kind: 'basic', note: 'Kuin ö, mutta huulet levällään.', examples: ['เยอะ'], part: O_PART },
    { id: 'əə', form: 'เ◌อ', withFinal: 'เ◌ิ◌', rom: 'əə', kind: 'basic', note: 'Kirjaimen ย edellä muoto on เ◌ย, kuten sanassa เลย ləəi.', examples: ['เธอ', 'เจอ'], finalExamples: ['เดิน', 'เปิด', 'เชิญ'], part: `${O_PART} Loppukonsonantin kanssa muoto on เ◌ิ◌ (เดิน dəən).` },
  ),
  ...pair({ id: 'ia', form: 'เ◌ียะ', rom: 'ia', kind: 'diphthong', examples: [], part: Y_PART }, { id: 'iia', form: 'เ◌ีย', rom: 'iia', kind: 'diphthong', examples: ['เรียน', 'เปียก', 'เมีย'], part: Y_PART }),
  ...pair({ id: 'ʉa', form: 'เ◌ือะ', rom: 'ʉa', kind: 'diphthong', examples: [], part: O_PART }, { id: 'ʉʉa', form: 'เ◌ือ', rom: 'ʉʉa', kind: 'diphthong', examples: ['เสือ', 'เมือง', 'เลือด'], part: `${O_PART} Se pysyy mukana myös loppukonsonantin kanssa (เมือง mʉʉang).` }),
  ...pair(
    { id: 'ua', form: '◌ัวะ', rom: 'ua', kind: 'diphthong', examples: [], part: W_PART },
    {
      id: 'uua',
      form: '◌ัว',
      withFinal: '◌ว◌',
      rom: 'uua',
      kind: 'diphthong',
      examples: ['ตัว', 'หัว', 'วัว'],
      finalExamples: ['สวย', 'สวน', 'ขวด'],
      part: W_PART,
      finalPart: `${W_PART} Loppukonsonantin kanssa ◌ั jää pois: สวน sǔuan = s + uua + n.`,
    },
  ),
  { id: 'am', form: '◌ำ', rom: 'am', len: 'short', kind: 'special', note: 'Päättyy m-ääneen. Kirjoitettuna lyhyt – muutamassa sanassa (น้ำ náam, vesi) ääntyy pitkänä. Toonimerkki pinotaan ◌ำ:n pikkuympyrän yläpuolelle, siksi muoto näyttää erilaiselta: น้ำ náam = น + ◌้ + ◌ำ.', examples: ['ดำ', 'ทำ', 'คำ'] },
  { id: 'ai-malai', form: 'ไ◌', rom: 'ai', len: 'short', kind: 'special', note: 'Merkin nimi on ไม้มลาย (máai má-laai). Tavallisin tapa kirjoittaa ai. Kirjoitettuna lyhyt – muutamassa sanassa (ได้ dâai, ไม้ máai) ääntyy pitkänä.', examples: ['ไป', 'ไฟ', 'ไว'] },
  { id: 'ai-muan', form: 'ใ◌', rom: 'ai', len: 'short', kind: 'special', note: 'Merkin nimi on ไม้ม้วน (máai múuan). Sama äänne kuin ไ◌, mutta vain noin 20 sanassa.', examples: ['ใจ', 'ใน', 'ใบ'] },
  { id: 'ao', form: 'เ◌า', rom: 'ao', len: 'short', kind: 'special', note: 'Päättyy o-ääneen.', examples: ['เอา', 'เรา', 'เสา'] },
]

export const VOWEL_BY_ID: ReadonlyMap<string, Vowel> = new Map(VOWELS.map((v) => [v.id, v]))

/** One written shape of a vowel: its base form, or its form before a final consonant. */
export interface VowelForm {
  /** Vowel id, plus "+" for the before-a-final form. */
  id: string
  vowel: Vowel
  text: string
  withFinal: boolean
  examples: string[]
  /** The invisible o (คน) has nothing to show, so it is taught but not drilled. */
  drillable: boolean
  /** Explains a letter in the form that is part of the vowel, not a consonant. */
  part?: string
}

export const VOWEL_FORMS: VowelForm[] = VOWELS.flatMap((v) => [
  { id: v.id, vowel: v, text: v.form, withFinal: false, examples: v.examples, drillable: true, part: v.part },
  ...(v.withFinal
    ? [
        {
          id: `${v.id}+`,
          vowel: v,
          text: v.withFinal,
          withFinal: true,
          examples: v.finalExamples ?? [],
          drillable: v.withFinal !== SLOT + SLOT,
          part: v.finalPart,
        },
      ]
    : []),
])

export const FORM_BY_ID: ReadonlyMap<string, VowelForm> = new Map(VOWEL_FORMS.map((f) => [f.id, f]))

export function vowelForm(id: string): VowelForm {
  const f = FORM_BY_ID.get(id)
  if (!f) throw new Error(`Unknown vowel form: ${id}`)
  return f
}

/** Something speech synthesis can read: the base form written on the silent อ (ใ◌ → ไอ, same sound). */
export const speakableVowel = (v: Vowel): string => (v.id === 'ai-muan' ? 'ไอ' : v.form.replaceAll(SLOT, 'อ'))
