import type { ReactNode } from 'react'
import type { ConsonantClass, Liveness, Tone, VowelLength } from '../data/types'
import { stepAnswer, wordOf, type Question, type ToneStep } from '../drills/questions'
import { firstConsonant } from '../engine/derivation'
import { CLASS_LONG_FI, CLASS_SHAPE, LEN_FI, LIVE_FI, TONE_FI } from '../i18n/fi'
import { ClassTag, Letter, RichText } from './common'
import { ClassReason, LiveDeadWhy } from './Explain'
import { ToneIcon } from './tones'

type StepsQuestion = Extract<Question, { kind: 'toneSteps' }>

const CLASS_BUTTONS: ConsonantClass[] = ['high', 'mid', 'low']
const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1)

const STEP_NAME: Record<ToneStep['id'], string> = { class: 'Luokka', live: 'Elävyys', len: 'Vokaali', tone: 'Tooni' }

/** The answer to a step in words: "▲ korkea luokka", "elävä", "lyhyt", "nouseva". */
function StepValue({ id, value }: { id: ToneStep['id']; value: string }) {
  if (id === 'class') return <>{CLASS_LONG_FI[value as ConsonantClass]}</>
  if (id === 'live') return <>{LIVE_FI[value as Liveness]}</>
  if (id === 'len') return <>{LEN_FI[value as VowelLength]} vokaali</>
  return <>{TONE_FI[value as Tone]}</>
}

/** The row of tone buttons: the pitch contour with its name. */
export function ToneButtons({ options, right, answer, onPick }: { options: Tone[]; right: Tone; answer?: string | null; onPick: (t: Tone) => void }) {
  const locked = answer !== undefined
  return (
    <div className="answers tones" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map((t) => (
        <button
          key={t}
          type="button"
          className={`answer tone-btn ${!locked ? '' : t === right ? 'right' : t === answer ? 'wrong' : 'dim'}`}
          disabled={locked}
          onClick={() => onPick(t)}
        >
          <ToneIcon tone={t} />
          {capitalize(TONE_FI[t])}
          {locked && (t === right || t === answer) && <span className="mark">{t === right ? '✓' : '✗'}</span>}
        </button>
      ))}
    </div>
  )
}

/**
 * Works out a tone one question at a time. Each answered step stays on screen as a line
 * with the right value (and the reason, if it went wrong), so the next step always starts
 * from correct facts. Afterwards only the steps that went wrong stay, one line each: the
 * feedback below repeats the whole derivation.
 */
export function ToneSteps({ q, given, locked, onStep }: { q: StepsQuestion; given: string[]; locked: boolean; onStep: (value: string) => void }) {
  const word = wordOf(q.word)
  const current = locked ? undefined : q.steps[given.length]

  const reason = (id: ToneStep['id']): ReactNode => {
    const first = firstConsonant(q.word)
    if (id === 'class')
      return (
        <>
          Ensimmäinen konsonantti on <Letter char={first} />. <ClassReason char={first} />
        </>
      )
    if (id === 'live') return <LiveDeadWhy thai={q.word} />
    if (id === 'len') return <>Lukuohje on {word.rom}: vokaali on {LEN_FI[word.len]}.</>
    return null
  }

  const doneLine = (step: ToneStep, value: string) => {
    const right = stepAnswer(q.word, step.id)
    const ok = value === right
    return (
      <li key={step.id} className={ok ? 'ok' : 'bad'}>
        <span className="step-head">
          <span className="step-name">{STEP_NAME[step.id]}</span>
          <span>
            {locked && !ok && (
              <>
                <s className="muted">
                  <StepValue id={step.id} value={value} />
                </s>{' '}
              </>
            )}
            <b>
              <StepValue id={step.id} value={right} />
            </b>
          </span>
          <span className="step-mark">{ok ? '✓' : '✗'}</span>
        </span>
        {!ok && !locked && (
          <span className="small step-why">
            Vastasit: <StepValue id={step.id} value={value} />. {reason(step.id)}
          </span>
        )}
      </li>
    )
  }

  const classGiven = q.steps[0].id !== 'class'
  const lines = q.steps.slice(0, given.length).map((step, i) => ({ step, value: given[i] }))
  const shown = locked ? lines.filter((l) => l.value !== stepAnswer(q.word, l.step.id)) : lines

  return (
    <div className="stack">
      {(shown.length > 0 || (classGiven && !locked)) && (
        <ol className="steps">
          {classGiven && !locked && (
            <li>
              <span className="step-head">
                <span className="step-name">Luokka</span> <ClassTag cls={word.cls} long />
              </span>
            </li>
          )}
          {shown.map((l) => doneLine(l.step, l.value))}
          {word.mark && !locked && (
            <li>
              <span className="step-head">
                <span className="step-name">Merkki</span>
                <span>
                  <RichText text={`◌${word.mark}`} /> <span className="small muted">elävyydellä ei ole väliä</span>
                </span>
              </span>
            </li>
          )}
        </ol>
      )}

      {current && (
        <>
          <p className="step-ask">{ASK_STEP[current.id]}</p>
          {current.id === 'class' ? (
            <div className="answers three">
              {CLASS_BUTTONS.filter((c) => current.options.includes(c)).map((c) => (
                <button key={c} type="button" className={`answer class-btn ${c}`} onClick={() => onStep(c)}>
                  {CLASS_SHAPE[c]} {capitalize(c === 'mid' ? 'keski' : c === 'high' ? 'korkea' : 'matala')}
                </button>
              ))}
            </div>
          ) : current.id === 'tone' ? (
            <ToneButtons options={current.options} right={word.tone} onPick={onStep} />
          ) : (
            <div className="answers two">
              {current.options.map((o) => (
                <button key={o} type="button" className="answer" onClick={() => onStep(o)}>
                  {capitalize(current.id === 'live' ? LIVE_FI[o as Liveness] : LEN_FI[o as VowelLength])}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

const ASK_STEP: Record<ToneStep['id'], string> = {
  class: 'Mihin luokkaan tavun ensimmäinen konsonantti kuuluu?',
  live: 'Toonimerkkiä ei ole. Onko tavu elävä vai kuollut?',
  len: 'Matala luokka ja kuollut tavu: onko vokaali lyhyt vai pitkä?',
  tone: 'Mikä tooni siitä tulee?',
}
