import type { ConsonantClass, LowKind } from './types'

export interface Lesson {
  id: string
  cls: ConsonantClass
  lowKind?: LowKind
  title: string
  letters: string[]
  /** Rare / obsolete letters: shown, but not needed to move on. */
  optional?: boolean
}

// Small groups so a beginner meets 3–5 new letters at a time.
// Order: mid → high → low paired (twins of the high letters) → low sonorant.
export const LESSONS: Lesson[] = [
  { id: 'mid-1', cls: 'mid', title: 'Keskiluokka 1', letters: ['ก', 'จ', 'ด', 'ต'] },
  { id: 'mid-2', cls: 'mid', title: 'Keskiluokka 2', letters: ['บ', 'ป', 'อ'] },
  { id: 'mid-rare', cls: 'mid', title: 'Keskiluokka: harvinaiset', letters: ['ฎ', 'ฏ'], optional: true },
  { id: 'high-1', cls: 'high', title: 'Korkea luokka 1', letters: ['ข', 'ถ', 'ผ', 'ฝ'] },
  { id: 'high-2', cls: 'high', title: 'Korkea luokka 2', letters: ['ส', 'ศ', 'ษ', 'ห', 'ฉ'] },
  { id: 'high-rare', cls: 'high', title: 'Korkea luokka: harvinaiset', letters: ['ฐ', 'ฃ'], optional: true },
  { id: 'lowp-1', cls: 'low', lowKind: 'paired', title: 'Matala, parit 1', letters: ['ค', 'ท', 'พ', 'ฟ'] },
  { id: 'lowp-2', cls: 'low', lowKind: 'paired', title: 'Matala, parit 2', letters: ['ช', 'ซ', 'ฮ', 'ธ', 'ภ'] },
  { id: 'lowp-rare', cls: 'low', lowKind: 'paired', title: 'Matala, parit: harvinaiset', letters: ['ฆ', 'ฑ', 'ฒ', 'ฌ', 'ฅ'], optional: true },
  { id: 'lows-1', cls: 'low', lowKind: 'sonorant', title: 'Matala, yksinäiset 1', letters: ['ง', 'น', 'ม', 'ย'] },
  { id: 'lows-2', cls: 'low', lowKind: 'sonorant', title: 'Matala, yksinäiset 2', letters: ['ร', 'ล', 'ว', 'ญ', 'ณ'] },
  // The id stays 'lows-rare' so earlier progress is kept; ฬ is common enough (นาฬิกา, กีฬา) to be required.
  { id: 'lows-rare', cls: 'low', lowKind: 'sonorant', title: 'Matala, yksinäiset 3', letters: ['ฬ'] },
]

export const LESSON_BY_ID: ReadonlyMap<string, Lesson> = new Map(LESSONS.map((l) => [l.id, l]))

export const MNEMONIC = {
  mid: { thai: 'ไก่ จิก เด็ก ตาย บน ปาก โอ่ง', rom: 'gài jìk dèk dtaai bon bpàak òong', fi: 'Kana nokkii lasta, joka kuolee saviruukun suulle.', letters: 'กจดตบปอ' },
  high: { thai: 'ผี ฝาก ถุง ข้าว สาร ให้ ฉัน', rom: 'pǐi fàak tǔng kâao sǎan hâi chǎn', fi: 'Aave antaa minulle säilöön pussillisen riisiä.', letters: 'ผฝถขสหฉ' },
} as const

/** A Thai name for something, always shown with its reading and meaning. */
export interface ThaiTerm {
  thai: string
  rom: string
  fi: string
  /** What speech synthesis reads, when the written form would be misread (ห นำ → หอ นำ). */
  speak?: string
}

export const HO_NAM_TERM: ThaiTerm = { thai: 'ห นำ', rom: 'hɔ̌ɔ nam', fi: '”johtava ห”', speak: 'หอ นำ' }
export const LIVE_DEAD_TERM: ThaiTerm = { thai: 'คำเป็น คำตาย', rom: 'kam bpen, kam dtaai', fi: 'elävä tavu, kuollut tavu' }

export interface ClassIntro {
  heading: string
  /** The Thai name of the topic, with romanization — a beginner cannot read it yet. */
  term?: ThaiTerm
  paragraphs: string[]
  /** Closing line followed by the class's coloured tag. */
  classLine?: string
  /** Show the ห นำ explanation (silent ห in front of a sonorant). */
  honam?: boolean
}

/** Shown before the first lesson of each group. */
export const INTROS: Record<string, ClassIntro> = {
  'mid-1': {
    heading: 'Keskiluokka',
    term: { thai: 'อักษรกลาง', rom: 'àk-sɔ̌ɔn glaang', fi: 'keskiluokan kirjaimet' },
    paragraphs: [
      'Thai on tonaalinen kieli: jokainen tavu lausutaan yhdellä viidestä sävelkulusta eli toonista, ja tooni muuttaa merkityksen. มา maa = tulla, ม้า máa = hevonen, หมา mǎa = koira.',
      'Thain 44 konsonanttia jakautuvat kolmeen luokkaan. Luokka on yksi niistä asioista, jotka kertovat, millä toonilla tavu lausutaan.',
      'Keskiluokassa on vain 9 kirjainta, joten se opetellaan ensin. Muistisäännön jokainen sana alkaa keskiluokan kirjaimella.',
    ],
    classLine: 'Keskiluokka näkyy sovelluksessa aina tällä värillä ja merkillä:',
  },
  'high-1': {
    heading: 'Korkea luokka',
    term: { thai: 'อักษรสูง', rom: 'àk-sɔ̌ɔn sǔung', fi: 'korkean luokan kirjaimet' },
    paragraphs: [
      'Korkeassa luokassa on 11 kirjainta. Muistisäännön sanat alkavat niistä seitsemällä: ผ ฝ ถ ข ส ห ฉ.',
      'Loput neljä ovat saman äänteen kaksoiskappaleita: ศ ษ (kuin ส), ฐ (kuin ถ) ja vanhentunut ฃ (kuin ข).',
    ],
    classLine: 'Korkea luokka näkyy aina tällä värillä ja merkillä:',
  },
  'lowp-1': {
    heading: 'Matala luokka',
    term: { thai: 'อักษรต่ำ', rom: 'àk-sɔ̌ɔn dtàm', fi: 'matalan luokan kirjaimet' },
    paragraphs: [
      'Kaikki loput 24 kirjainta ovat matalaa luokkaa. Tälle luokalle ei tarvita muistisääntöä: jos kirjain ei ole keski- eikä korkeaa luokkaa, se on matala.',
      'Parilliset (14 kpl) ovat korkean luokan kaksosia: sama äänne, eri luokka. ข ↔ ค, ถ ↔ ท, ผ ↔ พ, ฝ ↔ ฟ, ส ↔ ซ, ห ↔ ฮ, ฉ ↔ ช.',
    ],
    classLine: 'Matala luokka näkyy aina tällä värillä ja merkillä:',
  },
  'lows-1': {
    heading: 'Matala luokka: yksinäiset',
    term: { thai: 'อักษรเดี่ยว', rom: 'àk-sɔ̌ɔn dìiao', fi: 'yksinäiset kirjaimet' },
    paragraphs: [
      'Yksinäisillä (10 kpl: ง ญ ณ น ม ย ร ล ว ฬ) ei ole korkean luokan kaksosta.',
    ],
    honam: true,
  },
}

/** Finnish pronunciation hints for Paiboon initial sounds. */
export const SOUND_HINT: Record<string, string> = {
  g: 'kuin suomen k, ilman henkäystä',
  k: 'k + henkäys (kh)',
  ng: 'kuin sanassa kengät – myös sanan alussa',
  j: 'kuin tj, ilman henkäystä',
  ch: 'tš + henkäys',
  s: 'kuin suomen s',
  y: 'kuin suomen j',
  d: 'kuin suomen d',
  dt: 'kuin suomen t, ilman henkäystä',
  t: 't + henkäys (th)',
  n: 'kuin suomen n',
  b: 'kuin suomen b',
  bp: 'kuin suomen p, ilman henkäystä',
  p: 'p + henkäys (ph)',
  f: 'kuin suomen f',
  m: 'kuin suomen m',
  r: 'täryttävä r (puhekielessä usein l)',
  l: 'kuin suomen l',
  w: 'kuin englannin w',
  h: 'kuin suomen h',
  '': 'äänetön – vokaali alkaa suoraan',
}

export const FINAL_HINT: Record<string, string> = {
  k: 'katkeava k, ei henkäystä',
  t: 'katkeava t, ei henkäystä',
  p: 'katkeava p, ei henkäystä',
  ng: 'kuin sanassa kengät',
  n: 'kuin suomen n',
  m: 'kuin suomen m',
  y: 'kuin i: ai, ɔɔi, ui',
  w: 'kuin o tai u: ao, ɛɛo, iu',
}

// ── Phase 2: vowels and live/dead syllables

export interface VowelLesson {
  id: string
  title: string
  /** Vowel form ids (see VOWEL_FORMS). */
  forms: string[]
  optional?: boolean
  intro?: ClassIntro
}

// Short/long partners are taught together: length changes the tone, so it matters from day one.
export const VOWEL_LESSONS: VowelLesson[] = [
  {
    id: 'v-1',
    title: 'Vokaalit 1 · a, i',
    forms: ['a', 'aa', 'i', 'ii'],
    intro: {
      heading: 'Vokaalit',
      term: { thai: 'สระ', rom: 'sà-rà', fi: 'vokaali' },
      paragraphs: [
        'Vokaali kirjoitetaan konsonantin ympärille: eteen, taakse, yläpuolelle tai alle. Merkki ◌ näyttää, mihin konsonantti tulee – esimerkiksi ◌า + ม = มา maa.',
        'Lähes jokaisella vokaalilla on lyhyt ja pitkä pari. Pituus kuuluu ääntämisessä ja vaikuttaa myöhemmin tooniin, joten parit opetellaan yhdessä.',
        'Romanisoinnissa pitkä vokaali kirjoitetaan kahdesti: a on lyhyt, aa pitkä.',
      ],
    },
  },
  { id: 'v-2', title: 'Vokaalit 2 · u, ʉ', forms: ['u', 'uu', 'ʉ', 'ʉʉ'] },
  { id: 'v-3', title: 'Vokaalit 3 · e, ɛ', forms: ['e', 'ee', 'ɛ', 'ɛɛ'] },
  { id: 'v-4', title: 'Vokaalit 4 · o, ɔ', forms: ['o', 'oo', 'ɔ', 'ɔɔ'] },
  {
    id: 'v-5',
    title: 'Vokaalit 5 · ə ja liukuvokaalit',
    forms: ['ə', 'əə', 'iia', 'ʉʉa', 'uua'],
    intro: {
      heading: 'ə ja liukuvokaalit',
      paragraphs: [
        'ə on äänne, jota suomessa ei ole: kuin ö, mutta huulet levällään.',
        'Liukuvokaali (diftongi) on kahden vokaalin yhdistelmä, kuten suomen ”ie” tai ”uo”: เ◌ีย = iia, เ◌ือ = ʉʉa ja ◌ัว = uua. Ne kirjoitetaan usealla merkillä, mutta luetaan yhtenä vokaalina.',
      ],
    },
  },
  {
    id: 'v-6',
    title: 'Erikoisvokaalit',
    forms: ['am', 'ai-malai', 'ai-muan', 'ao'],
    intro: {
      heading: 'Erikoisvokaalit',
      term: { thai: 'สระเกิน', rom: 'sà-rà gəən', fi: '”ylimääräiset” vokaalit' },
      paragraphs: [
        'Nämä neljä luetaan lyhyiksi, mutta jokainen päättyy konsonantin kaltaiseen ääneen: ◌ำ m-ääneen, ไ◌ ja ใ◌ i-ääneen ja เ◌า o-ääneen.',
        'Siksi tällaista tavua voi venyttää kuten pitkää vokaalia. Thain kieliopissa sellaista tavua kutsutaan eläväksi tavuksi – se vaikuttaa siihen, millä toonilla tavu lausutaan. Elävät ja kuolleet tavut opetellaan omalla oppitunnillaan: Opi → Tavut.',
        'Näillä vokaaleilla tavu on valmis: perään ei enää tule loppukonsonanttia. Jos kirjoituksessa on vielä konsonantti, se kuuluu yleensä joko tavun alkuun tai seuraavaan tavuun.',
      ],
    },
  },
  {
    id: 'v-7',
    title: 'Kun perään tulee konsonantti',
    forms: ['a+', 'e+', 'ɛ+', 'o+', 'ɔɔ+', 'əə+', 'ʉʉ+', 'uua+'],
    intro: {
      heading: 'Vokaalin muoto loppukonsonantin kanssa',
      paragraphs: [
        'Osa vokaaleista muuttaa muotoaan, kun niiden perään tulee loppukonsonantti. Äänne pysyy samana – vain kirjoitusasu muuttuu.',
        'Tärkein: ◌ะ muuttuu muotoon ◌ั◌ (จะ jà → จับ jàp), ja lyhyt o katoaa kokonaan: pelkät kaksi konsonanttia luetaan o:lla (คน kon).',
      ],
    },
  },
  { id: 'v-rare', title: 'Lyhyet liukuvokaalit', forms: ['ia', 'ʉa', 'ua'], optional: true },
]

export const VOWEL_LESSON_BY_ID: ReadonlyMap<string, VowelLesson> = new Map(VOWEL_LESSONS.map((l) => [l.id, l]))

// ── Syllable lessons: rules for reading whole words

export const LIVE_DEAD_LESSON = { id: 'ld-1', title: 'Elävä ja kuollut tavu' } as const
export const READING_LESSON = { id: 'ld-2', title: 'Yhtymät ja äänettömät kirjaimet' } as const
export const SYLLABLE_LESSONS = [LIVE_DEAD_LESSON, READING_LESSON]

export interface ReadingRule {
  heading: string
  term?: ThaiTerm
  paragraphs: string[]
  /** Words from the checked list, each with what to notice in it. */
  words: { thai: string; note: string }[]
}

/** The pages of READING_LESSON. Words that need these rules are not drilled before it. */
export const READING_RULES: ReadingRule[] = [
  {
    heading: 'Kaksi konsonanttia tavun alussa',
    paragraphs: [
      'Tavu voi alkaa kahdella konsonantilla, kuten suomessa sanat ”plussa” ja ”kruunu”. Toinen niistä on aina ร, ล tai ว.',
      'Luokan ratkaisee ensimmäinen konsonantti.',
    ],
    words: [
      { thai: 'ปลา', note: 'ป + ล = bpl. Luokka tulee kirjaimesta ป: keski.' },
      { thai: 'ครู', note: 'ค + ร = kr. Luokka tulee kirjaimesta ค: matala.' },
      { thai: 'ขวา', note: 'ข + ว = kw. Luokka tulee kirjaimesta ข: korkea.' },
    ],
  },
  {
    heading: 'Merkki ◌์ vaientaa kirjaimen',
    term: { thai: 'การันต์', rom: 'gaa-ran', fi: 'vaiennettu kirjain' },
    paragraphs: [
      'Kun kirjaimen päällä on merkki ◌์, kirjainta ei lausuta lainkaan. Näitä on lähinnä lainasanoissa, joissa vanha kirjoitusasu on säilynyt.',
      'Sovelluksessa äänetön kirjain piirretään pelkkänä ääriviivana. Kun etsit tavun loppukonsonanttia, hyppää sen yli.',
    ],
    words: [
      { thai: 'สัตว์', note: 'ว์ on äänetön, joten viimeinen ääntyvä kirjain on ต: loppu on -t.' },
      { thai: 'ยักษ์', note: 'ษ์ on äänetön, joten viimeinen ääntyvä kirjain on ก: loppu on -k.' },
    ],
  },
  {
    heading: 'Kaksi alkua, jotka luetaan s',
    paragraphs: [
      'ทร (s): kirjaimet muodostavat yhdessä uuden äänteen. Paria ei lueta kirjain kerrallaan, vaan se ääntyy kuin siinä olisi ซ. Tätä ei voi päätellä kirjaimista – se pitää vain muistaa.',
      'สร (s): tässä ร on vain äänetön, ja ส lausutaan tavalliseen tapaan.',
      'Uusissa lainasanoissa pari voidaan lukea myös kirjain kerrallaan, kuten sanassa ทริป tríp (matka).',
    ],
    words: [
      { thai: 'ทราย', note: 'Ei t + r + aai, vaan s + aai. Luokka on matala, kuten kirjaimilla ท ja ซ.' },
      { thai: 'สร้าง', note: 'ร on äänetön: s + aang. Luokka tulee kirjaimesta ส: korkea.' },
    ],
  },
  {
    heading: 'Äänetön อ',
    term: { thai: 'อ นำ', rom: 'ɔɔ nam', fi: '”johtava อ”', speak: 'ออ นำ' },
    paragraphs: [
      'Neljässä hyvin yleisessä sanassa kirjaimen ย edessä on äänetön อ. Sitä ei lausuta, mutta tavu käyttäytyy kuin keskiluokan kirjaimella alkava, koska อ on keskiluokan kirjain.',
      'Sanoja on vain nämä neljä, joten ne voi opetella ulkoa.',
    ],
    words: [
      { thai: 'อย่า', note: '' },
      { thai: 'อยู่', note: '' },
      { thai: 'อย่าง', note: '' },
      { thai: 'อยาก', note: '' },
    ],
  },
]
