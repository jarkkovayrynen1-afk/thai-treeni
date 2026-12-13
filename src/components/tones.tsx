import { useEffect, type ReactNode } from 'react'
import { TONE_MARKS, TONE_PREVIEW_SHIFT } from '../data/toneLessons'
import type { ConsonantClass, Liveness, Tone, ToneMark, VowelLength, Word } from '../data/types'
import { deriveWord } from '../engine/derivation'
import { computeTone } from '../engine/tone'
import { TONE_FI, TONE_LONG_FI } from '../i18n/fi'
import { ALL_LESSONS, lockedBy, nextReadingLesson, TONE_PASS, tonePool, toneProgress } from '../progress'
import { href } from '../router'
import { recordTableOpen, useAppState } from '../storage/store'
import { ClassTag, RichText, ThaiText } from './common'

/** The pitch movement of each tone over one syllable; top = high pitch. */
const CONTOUR: Record<Tone, string> = {
  mid: 'M3 11 H29',
  low: 'M3 16 C12 17 20 18.5 29 19',
  falling: 'M3 6 C9 1.5 14 2 18 8 S25 18 29 19',
  high: 'M3 7 C14 7 22 6 29 2',
  rising: 'M3 16 C8 21 14 20 18 14 S25 5 29 3',
}

export function ToneIcon({ tone }: { tone: Tone }) {
  return (
    <svg className="tone-icon" viewBox="0 0 32 22" aria-hidden>
      <line x1="2" y1="11" x2="30" y2="11" className="base" />
      <path d={CONTOUR[tone]} />
    </svg>
  )
}

/** "⤴ nouseva tooni" — always with the word "tooni", because classes share the names. */
export function ToneTag({ tone }: { tone: Tone }) {
  return (
    <span className="tone-tag">
      <ToneIcon tone={tone} /> {TONE_LONG_FI[tone]}
    </span>
  )
}

/** "ข = ▲ korkea luokka · ei merkkiä · elävä → nouseva tooni" */
export function DerivationLine({ word }: { word: Word }) {
  const d = deriveWord(word)
  return (
    <span className="derivation" aria-label={d.line}>
      <span className={`th letter ${word.cls} ${d.silent ? 'silent' : ''}`}>{d.letter}</span>
      <span>=</span>
      <span>
        <ClassTag cls={word.cls} long /> ·
      </span>
      {d.facts.map((f, i) => (
        <span key={f}>
          <RichText text={f} />
          {i < d.facts.length - 1 && ' ·'}
        </span>
      ))}
      <span className="result">
        → <ToneTag tone={d.tone} />
      </span>
    </span>
  )
}

// ── Reference table

interface Situation {
  key: string
  label: ReactNode
  live: Liveness
  len: VowelLength
  mark: ToneMark
}

const SITUATIONS: Situation[] = [
  { key: 'live', label: 'elävä', live: 'live', len: 'long', mark: '' },
  { key: 'dead', label: 'kuollut', live: 'dead', len: 'short', mark: '' },
  ...TONE_MARKS.map(({ mark }) => ({ key: mark, label: <ThaiText text={`◌${mark}`} />, live: 'live' as const, len: 'long' as const, mark })),
]
const COLUMNS: ConsonantClass[] = ['mid', 'high', 'low']

/** The whole tone table, worked out by the tone engine so it can never disagree with the drills. */
export function ToneTable() {
  const cell = (cls: ConsonantClass, s: Situation) => {
    if ((s.mark === '๊' || s.mark === '๋') && cls !== 'mid') return <span className="muted">–</span>
    const tone = (len: VowelLength) => computeTone({ cls, live: s.live, len, mark: s.mark })
    const show = (t: Tone) => (
      <>
        <ToneIcon tone={t} />
        {TONE_FI[t]}
      </>
    )
    if (tone('short') === tone('long')) return show(tone('long'))
    return (
      <>
        <span className="by-length">
          <span className="muted">lyhyt</span> {show(tone('short'))}
        </span>
        <span className="by-length">
          <span className="muted">pitkä</span> {show(tone('long'))}
        </span>
      </>
    )
  }
  return (
    <div className="stack">
      <table className="tone-table">
        <thead>
          <tr>
            <th aria-label="Tavu" />
            {COLUMNS.map((c) => (
              <th key={c} scope="col">
                <ClassTag cls={c} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SITUATIONS.map((s) => (
            <tr key={s.key}>
              <th scope="row">{s.label}</th>
              {COLUMNS.map((c) => (
                <td key={c}>{cell(c, s)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small muted">
        Sarakkeet ovat luokkia, ruuduissa on tooni. Rivit ”elävä” ja ”kuollut” koskevat tavuja ilman toonimerkkiä. Merkin kanssa elävyydellä ei ole väliä.
      </p>
      <p className="small muted">Luokan ratkaisee aina tavun ensimmäinen konsonantti, myös silloin, kun se on äänetön.</p>
    </div>
  )
}

/** Counts one look at the table when shown. */
export function CountedToneTable() {
  useEffect(recordTableOpen, [])
  return <ToneTable />
}

const DAY_MS = 24 * 60 * 60 * 1000

/** How often the table has been needed: this week next to the week before. */
export function TableOpens({ now }: { now: number }) {
  const opens = useAppState((s) => s.tableOpens)
  const within = (from: number, to: number) => opens.filter((t) => t > now - from * DAY_MS && t <= now - to * DAY_MS).length
  const week = within(7, -1)
  const before = within(14, 7)
  return (
    <div className="card stack" style={{ gap: 8 }}>
      <h2>Kuinka usein avaat taulukon</h2>
      <div className="row" style={{ justifyContent: 'space-around', textAlign: 'center' }}>
        <div>
          <div className="big-number">{week}</div>
          <div className="small muted">viimeiset 7 päivää</div>
        </div>
        <div>
          <div className="big-number">{before}</div>
          <div className="small muted">edelliset 7 päivää</div>
        </div>
      </div>
      <p className="small muted">Tavoite on, että tarvitset taulukkoa yhä harvemmin.</p>
    </div>
  )
}

/** Lesson 5's picture: the same marks give the next tone along in the low class. */
export function ShiftTable() {
  return (
    <table className="tone-table">
      <thead>
        <tr>
          <th aria-label="Merkki" />
          <th scope="col">
            <ClassTag cls="mid" /> <ClassTag cls="high" />
          </th>
          <th scope="col">
            <ClassTag cls="low" />
          </th>
        </tr>
      </thead>
      <tbody>
        {TONE_PREVIEW_SHIFT.map((mark) => (
          <tr key={mark}>
            <th scope="row">
              <ThaiText text={`◌${mark}`} />
            </th>
            {(['mid', 'low'] as const).map((cls) => {
              const tone = computeTone({ cls, live: 'live', len: 'long', mark })
              return (
                <td key={cls}>
                  <ToneIcon tone={tone} />
                  {TONE_FI[tone]}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/**
 * What opens the next tone lesson, or the link to it once it is open. Renders nothing
 * before the first tone lesson and after the last one.
 */
export function NextToneLesson() {
  const lessonsDone = useAppState((s) => s.lessonsDone)
  const tonesPassed = useAppState((s) => s.tonesPassed)
  const log = useAppState((s) => s.toneLog)
  const next = ALL_LESSONS.find((l) => l.family === 'tone' && !lessonsDone.includes(l.id))
  if (!next || !lessonsDone.includes('t-1')) return null
  const lock = lockedBy(next, { lessonsDone, tonesPassed })
  if (!lock)
    return (
      <div className="card stack">
        <h2>Seuraava toonitunti on auki 🎉</h2>
        <a className="btn primary block" href={href(`oppitunti/${next.id}`)}>
          {next.title}
        </a>
      </div>
    )
  const { n, ok } = toneProgress(log, lock.id)
  return (
    <div className="card stack" style={{ gap: 8 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <b>{next.title}</b>
        <span className="badge">🔒 {ok} / {TONE_PASS.right}</span>
      </div>
      <div className="bar">
        <div style={{ width: `${Math.min(100, (100 * ok) / TONE_PASS.right)}%`, background: 'var(--ok)' }} />
      </div>
      <p className="small muted">
        Aukeaa, kun tunnin ”{lock.title}” sanoista {TONE_PASS.right} viimeisestä {TONE_PASS.answers} vastauksesta on oikein{n ? ` – nyt ${ok} / ${n}` : ''}.
      </p>
    </div>
  )
}

/** A tone lesson opened too early: what is missing, and a way past it. */
export function LockedToneLesson({ lock, onOpen }: { lock: (typeof ALL_LESSONS)[number]; onOpen: () => void }) {
  const lessonsDone = useAppState((s) => s.lessonsDone)
  const missing = !lessonsDone.includes(lock.id) ? lock : tonePool(lessonsDone).length ? undefined : nextReadingLesson(lessonsDone, 'tone')
  return (
    <div className="card stack">
      <h2>🔒 Tämä tunti ei ole vielä auki</h2>
      <p>Toonit opetellaan pala kerrallaan, jotta uudet säännöt eivät sekoitu edellisiin.</p>
      {missing ? (
        <a className="btn primary block" href={href(`oppitunti/${missing.id}`)}>
          Käy ensin: {missing.title}
        </a>
      ) : (
        <>
          <NextToneLesson />
          <a className="btn primary block" href={href('harjoitus', { drill: 'toneSteps', mode: 'calm', pool: `lesson:${lock.id}` })}>
            Harjoittele: {lock.title}
          </a>
        </>
      )}
      <button type="button" className="btn ghost" onClick={onOpen}>
        Avaa silti
      </button>
    </div>
  )
}
