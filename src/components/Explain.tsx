import type { ReactNode } from 'react'
import { consonant, CONSONANTS } from '../data/consonants'
import { MNEMONIC } from '../data/lessons'
import { wordOf } from '../drills/questions'
import { liveDeadReason } from '../engine/liveDead'
import { analyzeSpelling } from '../engine/spelling'
import { FINAL_LABEL, LEN_FI, LIVE_FI } from '../i18n/fi'
import { Letter, ThaiText } from './common'
import { VowelFormText } from './VowelCard'

// Short "why" texts shared by drill feedback and lessons.

/** Why a syllable is live or dead — the one-line version of the lesson. */
export function LiveDeadWhy({ thai }: { thai: string }) {
  const r = liveDeadReason(wordOf(thai))
  let why: ReactNode
  switch (r.kind) {
    case 'stop':
      why = (
        <>
          Loppukonsonantti <Letter char={r.final} /> ääntyy <b>{FINAL_LABEL[r.coda]}</b> – katkeava loppu →{' '}
        </>
      )
      break
    case 'sonorant':
    case 'glide':
      why = (
        <>
          Loppukonsonantti <Letter char={r.final} /> ääntyy <b>{FINAL_LABEL[r.coda]}</b> – soiva loppu →{' '}
        </>
      )
      break
    case 'special':
      why = (
        <>
          <VowelFormText id={r.vowel === 'ai' ? (thai.includes('ใ') ? 'ai-muan' : 'ai-malai') : r.vowel} /> päättyy{' '}
          {r.vowel === 'am' ? 'm' : r.vowel === 'ai' ? 'i' : 'o'}-ääneen →{' '}
        </>
      )
      break
    case 'open':
      why = <>Ei loppukonsonanttia ja vokaali on {LEN_FI[r.len]} → </>
  }
  return (
    <span>
      {why}
      <b>{LIVE_FI[r.live]}</b>
    </span>
  )
}

/** A word with its reading and meaning, why it is live or dead, and anything easy to misread. */
export function LiveDeadExplanation({ thai }: { thai: string }) {
  const w = wordOf(thai)
  return (
    <span className="stack" style={{ gap: 4 }}>
      <span>
        <ThaiText text={thai} /> {w.rom} · {w.fi}
      </span>
      <LiveDeadWhy thai={thai} />
      <SilentLetterNote thai={thai} />
      {w.mark && <span className="small muted">Toonimerkki ei vaikuta siihen, onko tavu elävä vai kuollut.</span>}
    </span>
  )
}

/** Says what is easy to misread: a silent letter, ทร = s, or a last letter that is no final (ใคร). */
export function SilentLetterNote({ thai }: { thai: string }) {
  const a = analyzeSpelling(thai)
  const silenced = thai[thai.indexOf('์') - 1]
  const silent = (char: string) => <span className={`th letter ${consonant(char).cls} silent`}>{char}</span>
  let note: ReactNode = null
  if (thai.includes('์')) note = <>{silent(silenced)} on äänetön (merkki ◌์), joten sitä ei lasketa loppukonsonantiksi.</>
  else if (a.cluster && (a.pre === 'ใ' || a.pre === 'ไ'))
    note = (
      <>
        Vokaalin <VowelFormText id={a.pre === 'ใ' ? 'ai-muan' : 'ai-malai'} /> perään ei tule loppukonsonanttia, joten <Letter char={a.cluster} /> kuuluu tavun alkuun:{' '}
        {consonant(a.initial).initial + consonant(a.cluster).initial}.
      </>
    )
  else if (a.leader) note = <>Alun {silent(a.leader)} on äänetön.</>
  else if (a.cluster === 'ร' && a.initial === 'ท') note = <>Alun <ThaiText text="ทร" /> luetaan yhdessä s.</>
  else if (a.cluster === 'ร' && 'สศจ'.includes(a.initial)) note = <>Alun {silent('ร')} on äänetön.</>
  return note && <span className="small muted">{note}</span>
}

/** Why a letter has its class: the mnemonic, or its high-class twin. */
export function ClassReason({ char }: { char: string }) {
  const c = consonant(char)
  if (c.cls === 'mid' || c.cls === 'high') {
    const m = MNEMONIC[c.cls]
    const inMnemonic = m.letters.includes(char)
    return (
      <span className="small">
        {inMnemonic ? 'Muistisääntö: ' : 'Sama äänne kuin muistisäännössä: '}
        <ThaiText text={m.thai} />
      </span>
    )
  }
  const twins = CONSONANTS.filter((x) => x.cls === 'high' && x.initial === c.initial && x.freq !== 'obsolete')
  return twins.length ? (
    <span className="small">
      Korkean luokan kaksonen:{' '}
      {twins.map((t) => (
        <span key={t.char}>
          <Letter char={t.char} />{' '}
        </span>
      ))}
      – sama äänne, eri luokka.
    </span>
  ) : (
    <span className="small">Yksinäinen – ei korkean luokan kaksosta. Ei muistisäännöissä → matala.</span>
  )
}
