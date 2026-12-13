import type { ToneBranch } from '../engine/tone'
import type { ConsonantClass, Tone, ToneMark } from './types'

// Phase 3: the tone rules in six small steps. Each step adds at most four facts, and says
// which of them are really new. tests/tones.test.ts checks every rule and every example
// word below against the tone engine.

export type ToneStage = 't-1' | 't-2' | 't-3' | 't-4' | 't-5' | 't-6'

/** Which lesson teaches each branch of the rules table. */
export const STAGE_OF_BRANCH: Record<ToneBranch, ToneStage> = {
  'mid-live': 't-1', 'mid-dead': 't-1',
  'mid-ek': 't-2', 'mid-tho': 't-2', 'mid-tri': 't-2', 'mid-chattawa': 't-2',
  'high-live': 't-3', 'high-dead': 't-3', 'high-ek': 't-3', 'high-tho': 't-3',
  'low-live': 't-4', 'low-dead-short': 't-4', 'low-dead-long': 't-4',
  'low-ek': 't-5', 'low-tho': 't-5',
  'honam-live': 't-6', 'honam-dead': 't-6', 'honam-ek': 't-6', 'honam-tho': 't-6', 'onam-ek': 't-6', 'onam-dead': 't-6',
}

/** Rules met seldom in real Thai: asked less often, so they do not crowd out the rest. */
export const RARE_BRANCHES: ReadonlySet<ToneBranch> = new Set<ToneBranch>(['mid-tri', 'mid-chattawa', 'onam-ek', 'onam-dead'])

export interface ToneRule {
  /** What the learner sees in the syllable, e.g. "elävä, ei merkkiä". */
  when: string
  branches: ToneBranch[]
  tone: Tone
  /** Set when the rule is already familiar: "sama kuin keskiluokassa". */
  same?: string
  words: string[]
}

export interface TonePage {
  heading: string
  paragraphs: string[]
  /** A special picture on the page: the five tones, or the four tone marks. */
  show?: 'tones' | 'marks' | 'shift'
  cls?: ConsonantClass
  rules?: ToneRule[]
  after?: string[]
}

export interface ToneLesson {
  id: ToneStage
  title: string
  /** One word per rule, shown on the lesson row. */
  preview: string
  /** Reminder on the last page, when the plain list of rules would not say enough. */
  summary?: string[]
  pages: TonePage[]
}

/** The five tones with how they sound, their accent in the readings, and a plain example. */
export const TONES: { tone: Tone; sound: string; accent: string; word: string }[] = [
  { tone: 'mid', sound: 'tasainen, tavallinen puhekorkeus', accent: 'aa', word: 'มา' },
  { tone: 'low', sound: 'pysyy matalalla', accent: 'àa', word: 'ปาก' },
  { tone: 'falling', sound: 'alkaa korkealta ja putoaa', accent: 'âa', word: 'มาก' },
  { tone: 'high', sound: 'korkealla, lopussa vielä vähän ylös', accent: 'áa', word: 'นก' },
  { tone: 'rising', sound: 'alkaa matalalta ja nousee', accent: 'ǎa', word: 'ขา' },
]

export const TONE_MARKS: { mark: Exclude<ToneMark, ''>; name: string; rom: string }[] = [
  { mark: '่', name: 'ไม้เอก', rom: 'máai èek' },
  { mark: '้', name: 'ไม้โท', rom: 'máai too' },
  { mark: '๊', name: 'ไม้ตรี', rom: 'máai dtrii' },
  { mark: '๋', name: 'ไม้จัตวา', rom: 'máai jàt-dtà-waa' },
]

/** The marks whose tone changes in the low class. */
export const TONE_PREVIEW_SHIFT: Exclude<ToneMark, ''>[] = ['่', '้']

export const TONE_LESSONS: ToneLesson[] = [
  {
    id: 't-1',
    title: 'Toonit 1 · keskiluokka',
    preview: 'ตา · ปาก',
    pages: [
      {
        heading: 'Viisi toonia',
        paragraphs: ['Tooni on tavun sävelkulku. Jos sävelkulku vaihtuu, vaihtuu myös sana.'],
        show: 'tones',
        after: ['Lukuohjeessa toonin näkee vokaalin päältä: esimerkiksi à on matala ja â laskeva. Jos vokaalin päällä ei ole mitään, tooni on keski.'],
      },
      {
        heading: 'Näin toonin päättelee',
        paragraphs: [
          '1. Katso tavun ensimmäistä konsonanttia. Mihin luokkaan se kuuluu?',
          '2. Onko tavussa toonimerkki? Merkit opetellaan seuraavalla tunnilla.',
          '3. Jos merkkiä ei ole: onko tavu elävä vai kuollut?',
          'Harjoituksessa nämä kysytään yksi kerrallaan. Aluksi kaikki sanat ovat keskiluokkaa, joten luokka on annettu valmiiksi.',
        ],
        after: [
          'Varo nimiä: luokilla ja tooneilla on osin samat nimet, mutta korkea luokka ei tarkoita korkeaa toonia. Luokka on kirjaimen ominaisuus, tooni on tavun sävelkulku.',
        ],
      },
      {
        heading: 'Keskiluokka ilman merkkiä',
        cls: 'mid',
        paragraphs: ['Kaksi sääntöä riittää alkuun:'],
        rules: [
          { when: 'elävä tavu', branches: ['mid-live'], tone: 'mid', words: ['ตา', 'กิน'] },
          { when: 'kuollut tavu', branches: ['mid-dead'], tone: 'low', words: ['ปาก', 'จับ'] },
        ],
      },
    ],
  },
  {
    id: 't-2',
    title: 'Toonit 2 · toonimerkit',
    preview: 'ไก่ · บ้าน',
    pages: [
      {
        heading: 'Neljä toonimerkkiä',
        paragraphs: [
          'Toonimerkki kirjoitetaan alkukonsonantin yläpuolelle. Kun merkki on, elävyydellä ei ole enää väliä: tooni tulee luokasta ja merkistä.',
        ],
        show: 'marks',
        after: [
          'Nimien loppuosat ovat vanhoja lukusanoja: yksi, kaksi, kolme ja neljä.',
          'Jos tavun alussa on kaksi konsonanttia, merkki on jälkimmäisen päällä. Luokan ratkaisee silti ensimmäinen.',
        ],
      },
      {
        heading: 'Merkit keskiluokassa',
        cls: 'mid',
        paragraphs: ['Toonit tulevat merkkien järjestyksessä: matala, laskeva, korkea, nouseva.'],
        rules: [
          { when: '◌่', branches: ['mid-ek'], tone: 'low', words: ['ไก่', 'ป่า'] },
          { when: '◌้', branches: ['mid-tho'], tone: 'falling', words: ['บ้าน', 'กุ้ง'] },
          { when: '◌๊', branches: ['mid-tri'], tone: 'high', words: ['โต๊ะ'] },
          { when: '◌๋', branches: ['mid-chattawa'], tone: 'rising', words: ['ตั๋ว'] },
        ],
        after: ['Merkit ◌๊ ja ◌๋ ovat harvinaisia, ja niitä käytetään vain keskiluokan kirjaimilla.'],
      },
    ],
  },
  {
    id: 't-3',
    title: 'Toonit 3 · korkea luokka',
    preview: 'ขา · ผัก · ไข่',
    pages: [
      {
        heading: 'Korkeassa luokassa on yksi uusi sääntö',
        cls: 'high',
        paragraphs: ['Elävä tavu ilman merkkiä saa nousevan toonin. Kaikki muu menee kuten keskiluokassa.'],
        rules: [
          { when: 'elävä tavu, ei merkkiä', branches: ['high-live'], tone: 'rising', words: ['ขา', 'สอง'] },
          { when: 'kuollut tavu, ei merkkiä', branches: ['high-dead'], tone: 'low', same: 'sama kuin keskiluokassa', words: ['ผัก'] },
          { when: '◌่', branches: ['high-ek'], tone: 'low', same: 'sama kuin keskiluokassa', words: ['ไข่'] },
          { when: '◌้', branches: ['high-tho'], tone: 'falling', same: 'sama kuin keskiluokassa', words: ['ข้าว'] },
        ],
      },
    ],
  },
  {
    id: 't-4',
    title: 'Toonit 4 · matala luokka',
    preview: 'คน · นก · มาก',
    pages: [
      {
        heading: 'Matala luokka ilman merkkiä',
        cls: 'low',
        paragraphs: [
          'Elävä tavu on helppo: keskitooni, kuten keskiluokassa.',
          'Kun tavu on kuollut, katso vielä vokaalia: onko se lyhyt vai pitkä? Muissa luokissa kuolleen tavun vokaalin pituudella ei ole väliä.',
        ],
        rules: [
          { when: 'elävä tavu', branches: ['low-live'], tone: 'mid', same: 'sama kuin keskiluokassa', words: ['คน', 'มา'] },
          { when: 'kuollut tavu, lyhyt vokaali', branches: ['low-dead-short'], tone: 'high', words: ['นก', 'รถ'] },
          { when: 'kuollut tavu, pitkä vokaali', branches: ['low-dead-long'], tone: 'falling', words: ['มาก', 'พูด'] },
        ],
      },
    ],
  },
  {
    id: 't-5',
    title: 'Toonit 5 · matala luokka ja merkit',
    preview: 'ไม่ · ม้า',
    pages: [
      {
        heading: 'Merkit matalassa luokassa',
        cls: 'low',
        paragraphs: ['Muistatko merkkien järjestyksen: matala, laskeva, korkea? Matalassa luokassa kumpikin merkki antaa järjestyksessä seuraavan toonin.'],
        show: 'shift',
        rules: [
          { when: '◌่', branches: ['low-ek'], tone: 'falling', words: ['ไม่', 'แม่'] },
          { when: '◌้', branches: ['low-tho'], tone: 'high', words: ['ม้า', 'ช้า'] },
        ],
        after: ['Merkkejä ◌๊ ja ◌๋ ei käytetä matalan luokan kirjaimilla.'],
      },
    ],
  },
  {
    id: 't-6',
    title: 'Toonit 6 · äänetön ห ja อ',
    preview: 'หมา · อยู่',
    summary: ['Äänetön ห → korkean luokan säännöt', 'Äänetön อ → keskiluokan säännöt', 'Olet nyt käynyt läpi kaikki toonisäännöt 🎉'],
    pages: [
      {
        heading: 'Äänetön ห: ei uusia sääntöjä',
        cls: 'high',
        paragraphs: [
          'Luokan ratkaisee aina tavun ensimmäinen konsonantti, myös silloin, kun sitä ei lausuta.',
          'ห on korkeaa luokkaa, joten tooni menee korkean luokan säännöillä:',
        ],
        rules: [
          { when: 'elävä tavu, ei merkkiä', branches: ['honam-live'], tone: 'rising', same: 'sama kuin korkeassa luokassa', words: ['หมา'] },
          { when: 'kuollut tavu, ei merkkiä', branches: ['honam-dead'], tone: 'low', same: 'sama kuin korkeassa luokassa', words: ['หมด'] },
          { when: '◌่', branches: ['honam-ek'], tone: 'low', same: 'sama kuin korkeassa luokassa', words: ['ใหม่'] },
          { when: '◌้', branches: ['honam-tho'], tone: 'falling', same: 'sama kuin korkeassa luokassa', words: ['หน้า'] },
        ],
      },
      {
        heading: 'Äänetön อ: neljä sanaa',
        cls: 'mid',
        paragraphs: ['อ on keskiluokkaa, joten tooni menee keskiluokan säännöillä. Sanoja on vain neljä, ja kaikissa on matala tooni.'],
        rules: [
          { when: '◌่', branches: ['onam-ek'], tone: 'low', same: 'sama kuin keskiluokassa', words: ['อย่า', 'อยู่', 'อย่าง'] },
          { when: 'kuollut tavu, ei merkkiä', branches: ['onam-dead'], tone: 'low', same: 'sama kuin keskiluokassa', words: ['อยาก'] },
        ],
      },
    ],
  },
]

export const TONE_LESSON_BY_ID: ReadonlyMap<string, ToneLesson> = new Map(TONE_LESSONS.map((l) => [l.id, l]))
