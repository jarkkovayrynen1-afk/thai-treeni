import type { Consonant, ConsonantClass, FinalSound } from './types'

// All 44 consonants in dictionary order.
// Class counts: mid 9, high 11, low 24 (14 paired + 10 sonorant).
// Non-finals (ไม่ใช้เป็นตัวสะกด): ฃ ฅ ฉ ฌ ผ ฝ ห อ ฮ.
export const CONSONANTS: Consonant[] = [
  { char: 'ก', name: 'ไก่', nameRom: 'gài', nameFi: 'kana', cls: 'mid', initial: 'g', final: 'k', freq: 'common' },
  { char: 'ข', name: 'ไข่', nameRom: 'kài', nameFi: 'muna', cls: 'high', initial: 'k', final: 'k', freq: 'common' },
  { char: 'ฃ', name: 'ขวด', nameRom: 'kùuat', nameFi: 'pullo', cls: 'high', initial: 'k', final: null, freq: 'obsolete', usage: 'Ei käytössä nykythaissa – tilalle kirjoitetaan ข.' },
  { char: 'ค', name: 'ควาย', nameRom: 'kwaai', nameFi: 'vesipuhveli', cls: 'low', lowKind: 'paired', initial: 'k', final: 'k', freq: 'common' },
  { char: 'ฅ', name: 'คน', nameRom: 'kon', nameFi: 'ihminen', cls: 'low', lowKind: 'paired', initial: 'k', final: null, freq: 'obsolete', usage: 'Ei käytössä nykythaissa – tilalle kirjoitetaan ค.' },
  { char: 'ฆ', name: 'ระฆัง', nameRom: 'rá-kang', nameFi: 'temppelikello', cls: 'low', lowKind: 'paired', initial: 'k', final: 'k', freq: 'rare', usage: 'Esim. ฆ่า kâa (tappaa) ja เมฆ mêek (pilvi).' },
  { char: 'ง', name: 'งู', nameRom: 'nguu', nameFi: 'käärme', cls: 'low', lowKind: 'sonorant', initial: 'ng', final: 'ng', freq: 'common' },
  { char: 'จ', name: 'จาน', nameRom: 'jaan', nameFi: 'lautanen', cls: 'mid', initial: 'j', final: 't', freq: 'common' },
  { char: 'ฉ', name: 'ฉิ่ง', nameRom: 'chìng', nameFi: 'pienet symbaalit', cls: 'high', initial: 'ch', final: null, freq: 'common' },
  { char: 'ช', name: 'ช้าง', nameRom: 'cháang', nameFi: 'norsu', cls: 'low', lowKind: 'paired', initial: 'ch', final: 't', freq: 'common' },
  { char: 'ซ', name: 'โซ่', nameRom: 'sôo', nameFi: 'ketju', cls: 'low', lowKind: 'paired', initial: 's', final: 't', freq: 'common' },
  { char: 'ฌ', name: 'เฌอ', nameRom: 'chəə', nameFi: 'puu', cls: 'low', lowKind: 'paired', initial: 'ch', final: null, freq: 'rare', usage: 'Harvinaisin: lähinnä ฌาปนกิจ chaa-bpà-ná-gìt (tuhkaus) temppelien ilmoituksissa.' },
  { char: 'ญ', name: 'หญิง', nameRom: 'yǐng', nameFi: 'nainen', cls: 'low', lowKind: 'sonorant', initial: 'y', final: 'n', freq: 'common' },
  { char: 'ฎ', name: 'ชฎา', nameRom: 'chá-daa', nameFi: 'tanssijan kruunu', cls: 'mid', initial: 'd', final: 't', freq: 'rare', usage: 'Esim. กฎหมาย gòt-mǎai (laki).' },
  { char: 'ฏ', name: 'ปฏัก', nameRom: 'bpà-dtàk', nameFi: 'keihäs', cls: 'mid', initial: 'dt', final: 't', freq: 'rare', usage: 'Esim. ปฏิทิน bpà-dtì-tin (kalenteri) ja ปรากฏ bpraa-gòt (ilmestyä).' },
  { char: 'ฐ', name: 'ฐาน', nameRom: 'tǎan', nameFi: 'jalusta', cls: 'high', initial: 't', final: 't', freq: 'rare', usage: 'Esim. รัฐบาล rát-tà-baan (hallitus).' },
  { char: 'ฑ', name: 'มณโฑ', nameRom: 'mon-too', nameFi: 'Montho (tarinan hahmo)', cls: 'low', lowKind: 'paired', initial: 't', initialNote: 't + henkäys (th), joissain sanoissa d', final: 't', freq: 'rare', usage: 'Esim. บัณฑิต ban-dìt (valmistunut – tässä ääntyy d).' },
  { char: 'ฒ', name: 'ผู้เฒ่า', nameRom: 'pûu-tâo', nameFi: 'vanhus', cls: 'low', lowKind: 'paired', initial: 't', final: 't', freq: 'rare', usage: 'Esim. วัฒนธรรม wát-tá-ná-tam (kulttuuri) ja ผู้เฒ่า pûu-tâo (vanhus).' },
  { char: 'ณ', name: 'เณร', nameRom: 'neen', nameFi: 'noviisimunkki', cls: 'low', lowKind: 'sonorant', initial: 'n', final: 'n', freq: 'common' },
  { char: 'ด', name: 'เด็ก', nameRom: 'dèk', nameFi: 'lapsi', cls: 'mid', initial: 'd', final: 't', freq: 'common' },
  { char: 'ต', name: 'เต่า', nameRom: 'dtào', nameFi: 'kilpikonna', cls: 'mid', initial: 'dt', final: 't', freq: 'common' },
  { char: 'ถ', name: 'ถุง', nameRom: 'tǔng', nameFi: 'pussi', cls: 'high', initial: 't', final: 't', freq: 'common' },
  { char: 'ท', name: 'ทหาร', nameRom: 'tá-hǎan', nameFi: 'sotilas', cls: 'low', lowKind: 'paired', initial: 't', final: 't', freq: 'common' },
  { char: 'ธ', name: 'ธง', nameRom: 'tong', nameFi: 'lippu', cls: 'low', lowKind: 'paired', initial: 't', final: 't', freq: 'common' },
  { char: 'น', name: 'หนู', nameRom: 'nǔu', nameFi: 'hiiri', cls: 'low', lowKind: 'sonorant', initial: 'n', final: 'n', freq: 'common' },
  { char: 'บ', name: 'ใบไม้', nameRom: 'bai-máai', nameFi: 'lehti', cls: 'mid', initial: 'b', final: 'p', freq: 'common' },
  { char: 'ป', name: 'ปลา', nameRom: 'bplaa', nameFi: 'kala', cls: 'mid', initial: 'bp', final: 'p', freq: 'common' },
  { char: 'ผ', name: 'ผึ้ง', nameRom: 'pʉ̂ng', nameFi: 'mehiläinen', cls: 'high', initial: 'p', final: null, freq: 'common' },
  { char: 'ฝ', name: 'ฝา', nameRom: 'fǎa', nameFi: 'kansi', cls: 'high', initial: 'f', final: null, freq: 'common' },
  { char: 'พ', name: 'พาน', nameRom: 'paan', nameFi: 'jalallinen tarjotin', cls: 'low', lowKind: 'paired', initial: 'p', final: 'p', freq: 'common' },
  { char: 'ฟ', name: 'ฟัน', nameRom: 'fan', nameFi: 'hammas', cls: 'low', lowKind: 'paired', initial: 'f', final: 'p', freq: 'common' },
  { char: 'ภ', name: 'สำเภา', nameRom: 'sǎm-pao', nameFi: 'kiinalainen purjelaiva', cls: 'low', lowKind: 'paired', initial: 'p', final: 'p', freq: 'common' },
  { char: 'ม', name: 'ม้า', nameRom: 'máa', nameFi: 'hevonen', cls: 'low', lowKind: 'sonorant', initial: 'm', final: 'm', freq: 'common' },
  { char: 'ย', name: 'ยักษ์', nameRom: 'yák', nameFi: 'jättiläinen', cls: 'low', lowKind: 'sonorant', initial: 'y', final: 'y', freq: 'common' },
  { char: 'ร', name: 'เรือ', nameRom: 'rʉʉa', nameFi: 'vene', cls: 'low', lowKind: 'sonorant', initial: 'r', final: 'n', freq: 'common' },
  { char: 'ล', name: 'ลิง', nameRom: 'ling', nameFi: 'apina', cls: 'low', lowKind: 'sonorant', initial: 'l', final: 'n', freq: 'common' },
  { char: 'ว', name: 'แหวน', nameRom: 'wɛ̌ɛn', nameFi: 'sormus', cls: 'low', lowKind: 'sonorant', initial: 'w', final: 'w', freq: 'common' },
  { char: 'ศ', name: 'ศาลา', nameRom: 'sǎa-laa', nameFi: 'paviljonki', cls: 'high', initial: 's', final: 't', freq: 'common' },
  { char: 'ษ', name: 'ฤๅษี', nameRom: 'rʉʉ-sǐi', nameFi: 'erakko', cls: 'high', initial: 's', final: 't', freq: 'common' },
  { char: 'ส', name: 'เสือ', nameRom: 'sʉ̌ʉa', nameFi: 'tiikeri', cls: 'high', initial: 's', final: 't', freq: 'common' },
  { char: 'ห', name: 'หีบ', nameRom: 'hìip', nameFi: 'arkku', cls: 'high', initial: 'h', initialNote: 'kuin suomen h. Joissain sanoissa äänetön, esim. หมา mǎa – siitä oma selitys myöhemmin', final: null, freq: 'common' },
  { char: 'ฬ', name: 'จุฬา', nameRom: 'jù-laa', nameFi: 'tähtileija', cls: 'low', lowKind: 'sonorant', initial: 'l', final: 'n', freq: 'common', usage: 'Yleisissä sanoissa kuten นาฬิกา naa-lí-gaa (kello) ja กีฬา gii-laa (urheilu).' },
  { char: 'อ', name: 'อ่าง', nameRom: 'àang', nameFi: 'vati, allas', cls: 'mid', initial: '', initialNote: 'ei omaa ääntä: tavu alkaa suoraan vokaalilla', final: null, freq: 'common' },
  { char: 'ฮ', name: 'นกฮูก', nameRom: 'nók-hûuk', nameFi: 'pöllö', cls: 'low', lowKind: 'paired', initial: 'h', final: null, freq: 'common' },
]

export const CONSONANT_BY_CHAR: ReadonlyMap<string, Consonant> = new Map(CONSONANTS.map((c) => [c.char, c]))

export function consonant(char: string): Consonant {
  const c = CONSONANT_BY_CHAR.get(char)
  if (!c) throw new Error(`Not a consonant: ${char}`)
  return c
}

export const isConsonant = (ch: string | undefined): boolean => ch !== undefined && CONSONANT_BY_CHAR.has(ch)

/** The eight sonorants that ห can lead (ห นำ). ฬ and ณ never take ห. */
export const HO_NAM_SONORANTS = 'งญนมยรลว'

// What speech synthesis reads for each letter name: the letter with its inherent ɔɔ
// plus the name word, spelled the way it is PRONOUNCED. Speech engines misread silent
// letters and old spellings (ยักษ์ came out as "yak yai", ฃอ as nothing), so those
// are respelled phonetically: ยักษ์ → ยัก, ฐาน → ถาน, ฤๅษี → รือสี.
const SPEAK: Record<string, string> = {
  ก: 'กอ ไก่', ข: 'ขอ ไข่', ฃ: 'ขอ ขวด', ค: 'คอ ควาย', ฅ: 'คอ คน', ฆ: 'คอ ระฆัง', ง: 'งอ งู',
  จ: 'จอ จาน', ฉ: 'ฉอ ฉิ่ง', ช: 'ชอ ช้าง', ซ: 'ซอ โซ่', ฌ: 'ชอ เชอ', ญ: 'ยอ หญิง',
  ฎ: 'ดอ ชะดา', ฏ: 'ตอ ปะตัก', ฐ: 'ถอ ถาน', ฑ: 'ทอ มนโท', ฒ: 'ทอ ผู้เท่า', ณ: 'นอ เนน',
  ด: 'ดอ เด็ก', ต: 'ตอ เต่า', ถ: 'ถอ ถุง', ท: 'ทอ ทะหาน', ธ: 'ทอ ทง', น: 'นอ หนู',
  บ: 'บอ ใบไม้', ป: 'ปอ ปลา', ผ: 'ผอ ผึ้ง', ฝ: 'ฝอ ฝา', พ: 'พอ พาน', ฟ: 'ฟอ ฟัน', ภ: 'พอ สำเภา',
  ม: 'มอ ม้า', ย: 'ยอ ยัก', ร: 'รอ เรือ', ล: 'ลอ ลิง', ว: 'วอ แหวน', ศ: 'สอ สาลา', ษ: 'สอ รือสี',
  ส: 'สอ เสือ', ห: 'หอ หีบ', ฬ: 'ลอ จุลา', อ: 'ออ อ่าง', ฮ: 'ฮอ นกฮูก',
}

/** Text for speech synthesis — said once, exactly as written here. */
export function spokenName(c: Consonant): string {
  return SPEAK[c.char]
}

/** Paiboon romanization of the whole letter name, e.g. "gɔɔ gài", "kɔ̌ɔ kài". */
export function letterNameRom(c: Consonant): string {
  const vowel = c.cls === 'high' ? 'ɔ̌ɔ' : 'ɔɔ'
  return `${c.initial}${vowel} ${c.nameRom}`
}

export const CLASS_ORDER: ConsonantClass[] = ['mid', 'high', 'low']

export const FINAL_SOUNDS: FinalSound[] = ['k', 't', 'p', 'ng', 'n', 'm', 'y', 'w']
