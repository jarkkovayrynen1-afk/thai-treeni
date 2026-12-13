import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from 'react'
import { BackLink, ClassTag, Letter, SpeakButton, ThaiText, ToneMarkNote } from '../components/common'
import { ClassReason, LiveDeadExplanation, LiveDeadWhy, SilentLetterNote } from '../components/Explain'
import { CountedToneTable, DerivationLine, NextToneLesson } from '../components/tones'
import { ToneButtons, ToneSteps } from '../components/ToneSteps'
import { LengthTag, VowelExamples, VowelFormText } from '../components/VowelCard'
import { consonant, letterNameRom, spokenName } from '../data/consonants'
import { FINAL_HINT, MNEMONIC, SOUND_HINT } from '../data/lessons'
import type { ConsonantClass, Liveness, Tone, VowelLength, Word } from '../data/types'
import { speakableVowel, VOWEL_BY_ID, vowelForm } from '../data/vowels'
import { exampleFor } from '../drills/examples'
import { drillApplies, isCorrect, itemResults, isReviewTurn, makeQuestion, questionItem, stepAnswer, wordOf, type Answer, type Question } from '../drills/questions'
import { taughtSkills } from '../curriculum'
import { CLASS_FI, CLASS_SHAPE, DRILL_FI, FINAL_LABEL, initialLabel, LEN_FI, LIVE_FI } from '../i18n/fi'
import { ALL_LESSONS, drillsOf, familyOf, learnedItems, nextReadingLesson, POOL_PREFIX, recordToneAnswer, resolvePool, type Family } from '../progress'
import { href, navigate } from '../router'
import { speak, useThaiVoice } from '../speech/speak'
import { getState, recordAnswer, recordRound, useAppState, type DrillId, type DrillParam } from '../storage/store'

const ROUND_LENGTH = 20
/** Questions that take more thinking get this much longer in fast mode. */
export const EXTRA_SECONDS = 3
const SLOW_KINDS: ReadonlySet<Question['kind']> = new Set<Question['kind']>(['sound', 'tone'])
/** Fast mode: how long the answer stays on screen before the next question. */
const FAST_SHOW_RIGHT_MS = 900
const FAST_SHOW_WRONG_MS = 2200

type Phase = 'asking' | 'feedback' | 'summary'

interface Result {
  q: Question
  answer: Answer | null
  /** Right AND without listening first — only these count. */
  correct: boolean
  hinted: boolean
}

/** What 🔊 reads for a question. */
function speechFor(q: Question): string {
  switch (q.kind) {
    case 'sound':
      return `${q.correct[0]}อ`
    case 'vowelSound':
    case 'vowelLength':
      return speakableVowel(vowelForm(q.form).vowel)
    case 'liveDead':
    case 'tone':
    case 'toneSteps':
      return q.word
    default:
      return spokenName(consonant(q.letter))
  }
}

/**
 * Consonant-question feedback shows the letter's name word (and the mnemonic for class
 * questions); those may carry tone marks. Vowel examples and live/dead explanations
 * explain marks themselves.
 */
function thaiInExplanation(q: Question): string[] {
  if (q.kind !== 'class' && q.kind !== 'initial' && q.kind !== 'final') return []
  const c = consonant(q.letter)
  if (q.kind === 'class') return c.cls !== 'low' ? [MNEMONIC[c.cls].thai] : []
  return [c.name, exampleFor(c.char, q.kind, taughtNow())?.thai ?? '']
}

const taughtNow = () => taughtSkills(getState().lessonsDone)

/** Listening before answering gives the answer away, except in sound questions. */
const listeningIsHint = (q: Question) => q.kind !== 'sound'

const EMPTY_TEXT: Record<Family, string> = {
  consonant: 'Tähän harjoitukseen ei ole vielä tarpeeksi opittuja kirjaimia. Käy läpi seuraava oppitunti.',
  vowel: 'Tähän harjoitukseen ei ole vielä tarpeeksi opittuja vokaaleja. Käy läpi vokaalioppitunti.',
  syllable: 'Tämä harjoitus kysyy vain tavuja, joiden kaikki kirjaimet, vokaalit ja säännöt olet jo käynyt läpi. Niitä ei ole vielä tarpeeksi.',
  tone: 'Tämä harjoitus kysyy vain sanoja, joiden kirjaimet, vokaalit ja toonisäännöt olet jo käynyt läpi. Niitä ei ole vielä tarpeeksi.',
}

/** What to study when a drill is closed. */
function nextStep(family: Family) {
  if (family !== 'syllable' && family !== 'tone') return undefined
  const { lessonsDone } = getState()
  return nextReadingLesson(lessonsDone, family) ?? (family === 'tone' ? ALL_LESSONS.find((l) => l.id === 't-1') : undefined)
}

export function Drill({ drill, mode: wantedMode, poolSpec }: { drill: DrillParam; mode: 'calm' | 'fast'; poolSpec: string | null }) {
  // Working step by step is never timed.
  const mode = drill === 'toneSteps' ? 'calm' : wantedMode
  const settings = useAppState((s) => s.settings)
  const family = familyOf(drill)
  // The pool is fixed for the round, even if a lesson gets marked done meanwhile.
  const pool = useMemo(() => resolvePool(poolSpec, getState().lessonsDone, family), [poolSpec, family])
  const known = useMemo(() => learnedItems(getState().lessonsDone, family), [family])
  // A tone lesson's round mixes in earlier rules; "practise only these" must not.
  const review = useMemo(() => (poolSpec?.startsWith('lesson:') ? known.filter((item) => !pool.includes(item)) : []), [poolSpec, known, pool])
  const drills = useMemo(() => drillsOf(drill).filter((d) => drillApplies(d, pool, known)), [drill, pool, known])

  const [round, setRound] = useState(0)
  const [results, setResults] = useState<Result[]>([])
  const [q, setQ] = useState<Question | null>(null)
  const [phase, setPhase] = useState<Phase>('asking')
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const [hinted, setHinted] = useState(false)
  const [tableOpen, setTableOpen] = useState(false)
  const voice = useThaiVoice()
  const recent = useRef<string[]>([])
  const turn = useRef(0)
  const timers = useRef<number[]>([])

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
  }
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))

  const nextQuestion = useCallback(() => {
    clearTimers()
    const d = drills[Math.floor(Math.random() * drills.length)]
    const question = makeQuestion(d, {
      pool,
      known,
      review: isReviewTurn(turn.current) ? review : [],
      stats: getState().stats,
      recent: recent.current,
      rng: Math.random,
    })
    turn.current++
    const keep = Math.min(2, pool.length - 1)
    recent.current = keep > 0 ? [...recent.current, questionItem(question)].slice(-keep) : []
    setQ(question)
    setAnswer(null)
    setPicked([])
    setHinted(false)
    setPhase('asking')
  }, [drills, pool, known, review])

  useEffect(() => {
    turn.current = 0
    if (drills.length) nextQuestion()
    return clearTimers
  }, [drills, nextQuestion, round])

  const finish = (all: Result[]) => {
    clearTimers()
    recordRound({ at: Date.now(), drill, mode, score: all.filter((r) => r.correct).length, total: all.length })
    setPhase('summary')
  }

  const submit = (a: Answer | null) => {
    if (!q || phase !== 'asking') return
    clearTimers()
    const right = a !== null && isCorrect(q, a)
    // A hinted answer still teaches, but the item is treated as not known yet.
    const correct = right && !hinted
    const drillId: DrillId = q.kind
    for (const [item, ok] of itemResults(q, a)) recordAnswer(drillId, item, ok && !hinted)
    if (q.kind === 'tone' || q.kind === 'toneSteps') recordToneAnswer(wordOf(q.word), correct)
    const all = [...results, { q, answer: a, correct, hinted }]
    setResults(all)
    setAnswer(a)
    setPhase('feedback')
    if (mode === 'fast' && !waitsForReader(q, right)) {
      const last = all.length >= ROUND_LENGTH
      later(() => (last ? finish(all) : nextQuestion()), right ? FAST_SHOW_RIGHT_MS : FAST_SHOW_WRONG_MS)
    } else if (mode === 'calm' && voice && settings.speakAfterAnswer && !hinted) {
      // Said once: if the hint button already played it, don't repeat it.
      speak(speechFor(q), voice)
    }
  }

  // Fast mode countdown: one timer per question. The effect event always sees the
  // latest round state, so a timeout never acts on stale results.
  const seconds = q ? settings.seconds + (SLOW_KINDS.has(q.kind) ? EXTRA_SECONDS : 0) : 0
  const onTimeout = useEffectEvent(() => submit(null))
  useEffect(() => {
    if (mode !== 'fast' || phase !== 'asking' || !q) return
    const t = window.setTimeout(onTimeout, seconds * 1000)
    return () => window.clearTimeout(t)
  }, [mode, phase, q, seconds])

  if (!drills.length) {
    return (
      <div className="page drill">
        <div className="topbar">
          <BackLink to="harjoittele" />
          <h1>{DRILL_FI[drill]}</h1>
        </div>
        <div className="card stack">
          <p>{EMPTY_TEXT[family]}</p>
          {nextStep(family) ? (
            <a className="btn primary" href={href(`oppitunti/${nextStep(family)!.id}`)}>
              Seuraavaksi: {nextStep(family)!.title}
            </a>
          ) : (
            <a className="btn primary" href={href('oppitunnit')}>
              Oppitunnit
            </a>
          )}
        </div>
      </div>
    )
  }

  if (phase === 'summary') {
    return (
      <Summary
        results={results}
        drill={drill}
        family={family}
        mode={mode}
        onAgain={() => {
          setResults([])
          recent.current = []
          setRound((r) => r + 1)
        }}
        onMissed={(items) => navigate('harjoitus', { drill, mode: 'calm', pool: `${POOL_PREFIX[family]}:${items.join(',')}` })}
      />
    )
  }

  if (!q) return null
  const correct = answer !== null && isCorrect(q, answer)
  const hintable = phase === 'asking' && listeningIsHint(q)
  const hideClass =
    phase === 'asking' &&
    (q.kind === 'class' || (q.kind === 'toneSteps' && q.steps[0].id === 'class' && picked.length === 0)
      ? !settings.colorInClassQuestions
      : q.kind === 'tone' && !settings.colorInToneQuestions)
  const isTone = q.kind === 'tone' || q.kind === 'toneSteps'

  return (
    <div className="page drill">
      <div className="topbar">
        <BackLink to="harjoittele" label="Lopeta" />
        <div className="progress" aria-label={`Kysymys ${results.length + (phase === 'asking' ? 1 : 0)} / ${ROUND_LENGTH}`}>
          <div style={{ width: `${(100 * results.length) / ROUND_LENGTH}%` }} />
        </div>
        <span className="small muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {results.filter((r) => r.correct).length} / {results.length}
        </span>
      </div>
      {mode === 'fast' && (
        <div className="timer">
          {phase === 'asking' && <div key={results.length} className="timer-fill" style={{ animationDuration: `${seconds}s`, background: 'var(--muted)' }} />}
        </div>
      )}

      <div className={`prompt ${phase === 'feedback' ? `answered ${correct ? 'flash-ok' : 'flash-bad'}` : ''}`}>
        <PromptItem q={q} hideClass={hideClass} />
        {ASK[q.kind] && <div className="ask">{ASK[q.kind]}</div>}
        <div className="row" style={{ gap: 4 }}>
          <SpeakButton text={speechFor(q)} showLabel label={hintable ? 'Kuuntele (vihje)' : 'Kuuntele'} onSpeak={() => hintable && setHinted(true)} />
          {isTone && mode === 'calm' && phase === 'asking' && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setHinted(true)
                setTableOpen(true)
              }}
            >
              ▦ Taulukko (vihje)
            </button>
          )}
        </div>
      </div>

      <Answers q={q} phase={phase} answer={answer} picked={picked} setPicked={setPicked} submit={submit} />

      {phase === 'feedback' && (
        <div className={`feedback ${correct ? 'ok' : 'bad'}`} role="status">
          {correct ? '✓ Oikein' : answer === null ? '⏱ Aika loppui' : q.kind === 'toneSteps' ? missedSteps(q, answer as string[]) : '✗ Väärin'}
          {correct && hinted && ' – vihjeen avulla, joten tämä tulee pian uudestaan'}
          <div className="explain">
            <Explanation q={q} brief={mode === 'fast' && correct} />
          </div>
          <ToneMarkNote texts={thaiInExplanation(q)} compact />
        </div>
      )}

      {phase === 'feedback' && (mode === 'calm' || waitsForReader(q, correct)) && (
        <button
          type="button"
          className="btn primary block continue"
          onClick={() => (results.length >= ROUND_LENGTH ? finish(results) : nextQuestion())}
          autoFocus
        >
          Jatka
        </button>
      )}

      {tableOpen && (
        <div className="sheet-backdrop" onClick={() => setTableOpen(false)}>
          <div className="sheet stack" role="dialog" aria-modal="true" aria-label="Toonitaulukko" onClick={(e) => e.stopPropagation()}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h2>Toonitaulukko</h2>
              <button type="button" className="icon-btn" aria-label="Sulje" onClick={() => setTableOpen(false)}>
                ✕
              </button>
            </div>
            <CountedToneTable />
          </div>
        </div>
      )}
    </div>
  )
}

/** "✗ Yksi kohta meni väärin": the tone itself may still have been right. */
function missedSteps(q: Extract<Question, { kind: 'toneSteps' }>, given: string[]): string {
  const missed = q.steps.filter((s, i) => given[i] !== stepAnswer(q.word, s.id)).length
  return missed === 1 ? '✗ Yksi kohta meni väärin' : `✗ ${missed} kohtaa meni väärin`
}

/** A missed tone shows its whole derivation, which takes longer to read than a timer gives. */
const waitsForReader = (q: Question, right: boolean) => q.kind === 'tone' && !right

const ASK: Record<Question['kind'], string> = {
  class: 'Mihin luokkaan kirjain kuuluu?',
  initial: 'Miltä kirjain kuulostaa yksinään tavun alussa?',
  final: 'Miltä kirjain kuulostaa tavun lopussa?',
  sound: 'Mitkä kirjaimet alkavat tällä äänteellä? Valitse kaikki.',
  vowelSound: 'Miltä vokaali kuulostaa?',
  vowelLength: 'Onko vokaali lyhyt vai pitkä?',
  liveDead: 'Onko tavu elävä vai kuollut?',
  tone: 'Millä toonilla sana lausutaan?',
  // Each step asks its own question.
  toneSteps: '',
}

function PromptItem({ q, hideClass }: { q: Question; hideClass: boolean }) {
  switch (q.kind) {
    case 'sound':
      return <div className="sound">{initialLabel(q.sound)}</div>
    case 'vowelSound':
    case 'vowelLength':
      return <VowelFormText id={q.form} className="big" />
    case 'liveDead':
    case 'tone':
    case 'toneSteps':
      return <ThaiText text={q.word} className="word-big" hideClass={hideClass} />
    default:
      return <Letter char={q.letter} className="big" hideClass={hideClass} />
  }
}

const CLASS_BUTTONS: ConsonantClass[] = ['high', 'mid', 'low']
const LENGTH_BUTTONS: VowelLength[] = ['short', 'long']
const LIVE_BUTTONS: Liveness[] = ['live', 'dead']
const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1)

function Answers({
  q,
  phase,
  answer,
  picked,
  setPicked,
  submit,
}: {
  q: Question
  phase: Phase
  answer: Answer | null
  picked: string[]
  setPicked: (p: string[]) => void
  submit: (a: Answer | null) => void
}) {
  const locked = phase !== 'asking'
  const state = (value: string, isRight: boolean) => {
    if (!locked) return ''
    if (isRight) return 'right'
    return value === answer ? 'wrong' : 'dim'
  }
  const mark = (value: string, isRight: boolean) =>
    locked && (isRight || value === answer) ? <span className="mark">{isRight ? '✓' : '✗'}</span> : null
  /** A row of plain answer buttons. */
  const buttons = (values: readonly string[], label: (v: string) => ReactNode, layout: string, extra = '') => (
    <div className={`answers ${layout}`}>
      {values.map((v) => {
        const isRight = isCorrect(q, v)
        return (
          <button key={v || 'silent'} type="button" className={`answer ${extra} ${state(v, isRight)}`} disabled={locked} onClick={() => submit(v)}>
            {label(v)}
            {mark(v, isRight)}
          </button>
        )
      })}
    </div>
  )

  switch (q.kind) {
    case 'class': {
      const right = consonant(q.letter).cls
      return (
        <div className={`answers ${locked ? 'locked' : ''}`}>
          {CLASS_BUTTONS.filter((c) => q.options.includes(c)).map((c) => (
            <button key={c} type="button" className={`answer class-btn ${c} ${state(c, c === right)}`} disabled={locked} onClick={() => submit(c)}>
              {CLASS_SHAPE[c]} {capitalize(CLASS_FI[c])}
              {mark(c, c === right)}
            </button>
          ))}
        </div>
      )
    }
    case 'initial':
      return buttons(q.options, initialLabel, 'two')
    case 'final':
      return (
        buttons(q.options, (f) => FINAL_LABEL[f as keyof typeof FINAL_LABEL], q.options.length <= 2 ? 'two' : q.options.length === 3 ? 'three' : 'four', 'compact')
      )
    case 'vowelSound':
      return buttons(q.options, (s) => <span className="rom">{s}</span>, 'two')
    case 'vowelLength':
      return buttons(LENGTH_BUTTONS, (l) => capitalize(LEN_FI[l as VowelLength]), 'two')
    case 'liveDead':
      return buttons(LIVE_BUTTONS, (l) => capitalize(LIVE_FI[l as Liveness]), 'two')
    case 'tone':
      return <ToneButtons options={q.options} right={wordOf(q.word).tone} answer={locked ? (answer as Tone | null) : undefined} onPick={submit} />
    case 'toneSteps':
      return (
        <ToneSteps
          q={q}
          given={picked}
          locked={locked}
          onStep={(value) => {
            const given = [...picked, value]
            setPicked(given)
            if (given.length === q.steps.length) submit(given)
          }}
        />
      )
    case 'sound': {
      const chosen = (answer as string[] | null) ?? []
      return (
        <div className="stack">
          <div className="answers four">
            {q.options.map((l) => {
              const isRight = q.correct.includes(l)
              const cls = !locked
                ? picked.includes(l)
                  ? 'selected'
                  : ''
                : isRight
                  ? chosen.includes(l)
                    ? 'right'
                    : 'right dim'
                  : chosen.includes(l)
                    ? 'wrong'
                    : 'dim'
              return (
                <button
                  key={l}
                  type="button"
                  className={`answer letter-opt ${cls}`}
                  aria-pressed={picked.includes(l)}
                  disabled={locked}
                  onClick={() => setPicked(picked.includes(l) ? picked.filter((x) => x !== l) : [...picked, l])}
                >
                  <Letter char={l} />
                  {locked && (isRight || chosen.includes(l)) && <span className="mark">{isRight ? '✓' : '✗'}</span>}
                </button>
              )
            })}
          </div>
          {!locked && (
            <button type="button" className="btn primary block" disabled={picked.length === 0} onClick={() => submit(picked)}>
              Tarkista
            </button>
          )}
        </div>
      )
    }
  }
}

function Explanation({ q, brief }: { q: Question; brief: boolean }) {
  switch (q.kind) {
    case 'sound':
      return (
        <span>
          <b>{initialLabel(q.sound)}</b> ({SOUND_HINT[q.sound]}):{' '}
          {q.correct.map((l) => (
            <Letter key={l} char={l} />
          ))}
        </span>
      )
    case 'vowelSound':
    case 'vowelLength':
      return <VowelExplanation form={q.form} />
    case 'liveDead':
      return <LiveDeadExplanation thai={q.word} />
    case 'tone':
    case 'toneSteps':
      return <ToneExplanation thai={q.word} brief={brief} />
  }
  const c = consonant(q.letter)
  const letter = <Letter char={c.char} />
  // The letter's name (ท ทหาร) is not a word with this sound in it — say what it is.
  const name = (
    <span className="small muted">
      Kirjaimen nimi: <ThaiText text={`${c.char} ${c.name}`} /> {letterNameRom(c)} (”{c.nameFi}”)
    </span>
  )
  switch (q.kind) {
    case 'class':
      return (
        <span className="stack" style={{ gap: 6 }}>
          <span>
            {letter} kuuluu luokkaan <ClassTag cls={c.cls} letter={c.char} />
          </span>
          <ClassReason char={c.char} />
        </span>
      )
    case 'initial':
      return (
        <span className="stack" style={{ gap: 6 }}>
          <span>
            {letter} tavun alussa = <b>{initialLabel(c.initial)}</b> · {c.initialNote ?? SOUND_HINT[c.initial]}
          </span>
          <WordExample word={exampleFor(c.char, 'initial', taughtNow())} />
          {name}
        </span>
      )
    case 'final':
      return (
        <span className="stack" style={{ gap: 6 }}>
          <span>
            {letter} tavun lopussa = <b>{FINAL_LABEL[c.final!]}</b> · {FINAL_HINT[c.final!]}
          </span>
          <WordExample word={exampleFor(c.char, 'final', taughtNow())} />
          {name}
        </span>
      )
  }
}

/** Reading, meaning and how the tone comes about. `brief` leaves the derivation out. */
function ToneExplanation({ thai, brief }: { thai: string; brief: boolean }) {
  const w = wordOf(thai)
  return (
    <span className="stack" style={{ gap: 6 }}>
      <span>
        <ThaiText text={thai} /> {w.rom} · {w.fi}
      </span>
      {!brief && (
        <>
          <DerivationLine word={w} />
          {!w.mark && (
            <span className="small muted">
              <LiveDeadWhy thai={thai} />
            </span>
          )}
          <SilentLetterNote thai={thai} />
        </>
      )}
    </span>
  )
}

/** "esim. บาท bàat · baht" — a checked word showing the sound in use. */
function WordExample({ word }: { word: Word | undefined }) {
  if (!word) return null
  return (
    <span>
      esim. <ThaiText text={word.thai} /> {word.rom} · {word.fi}
    </span>
  )
}

function VowelExplanation({ form }: { form: string }) {
  const f = vowelForm(form)
  const partner = f.vowel.pair ? VOWEL_BY_ID.get(f.vowel.pair) : undefined
  return (
    <span className="stack" style={{ gap: 6 }}>
      <span>
        <VowelFormText id={form} /> = <b className="rom">{f.vowel.rom}</b> · <LengthTag form={f} />
        {partner && (
          <span className="small">
            {' '}
            · pari <VowelFormText id={partner.id} /> <span className="rom">{partner.rom}</span>
          </span>
        )}
      </span>
      <VowelExamples form={f} limit={2} />
    </span>
  )
}

/** One item in a summary list, drawn the way its family is drawn everywhere else. */
function ItemView({ item, family }: { item: string; family: Family }) {
  if (family === 'consonant') return <Letter char={item} />
  if (family === 'vowel') return <VowelFormText id={item} />
  return <ThaiText text={item} />
}

function Summary({
  results,
  drill,
  family,
  mode,
  onAgain,
  onMissed,
}: {
  results: Result[]
  drill: DrillParam
  family: Family
  mode: 'calm' | 'fast'
  onAgain: () => void
  onMissed: (items: string[]) => void
}) {
  const score = results.filter((r) => r.correct).length
  const missed = [
    ...new Set(
      results
        .filter((r) => !r.correct)
        .flatMap((r) => (r.hinted ? [questionItem(r.q)] : itemResults(r.q, r.answer).filter(([, ok]) => !ok).map(([item]) => item))),
    ),
  ]
  return (
    <div className="page drill">
      <div className="topbar">
        <BackLink to="harjoittele" />
        <h1>Kierros valmis</h1>
      </div>
      <div className="card stack" style={{ textAlign: 'center' }}>
        <div className="big-number">
          {score} / {results.length}
        </div>
        <div className="muted">
          {DRILL_FI[drill]} · {mode === 'fast' ? 'pikakierros' : 'rauhallinen'}
        </div>
      </div>
      {missed.length > 0 ? (
        <div className="card stack">
          <h2>Harjoiteltavaa</h2>
          <div className="row" style={{ flexWrap: 'wrap', gap: '4px 14px', fontSize: family === 'consonant' ? '2.4rem' : '1.8rem' }}>
            {missed.map((item) => (
              <ItemView key={item} item={item} family={family} />
            ))}
          </div>
          <button type="button" className="btn block" onClick={() => onMissed(missed)}>
            Harjoittele vain näitä
          </button>
        </div>
      ) : (
        <div className="card">Kaikki oikein! 🎉</div>
      )}
      {family === 'tone' && <NextToneLesson />}
      <button type="button" className="btn primary block" onClick={onAgain}>
        Uusi kierros
      </button>
      <a className="btn block" href={href('harjoittele')}>
        Valmis
      </a>
    </div>
  )
}
