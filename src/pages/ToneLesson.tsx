import { useState } from 'react'
import { BackLink, ClassTag, RichText, SpeakButton, ThaiText } from '../components/common'
import { LessonShell } from '../components/LessonShell'
import { LockedToneLesson, ShiftTable, ToneIcon, ToneTag } from '../components/tones'
import { TONE_LESSON_BY_ID, TONE_MARKS, TONES, type TonePage, type ToneRule } from '../data/toneLessons'
import { wordOf } from '../drills/questions'
import { TONE_LONG_FI } from '../i18n/fi'
import { lockedBy, type AnyLesson } from '../progress'
import { useAppState } from '../storage/store'
import { FAMILY_SLUG } from '../useFamily'

/** A checked word with 🔊, its reading and its meaning. */
function WordLine({ thai }: { thai: string }) {
  const w = wordOf(thai)
  return (
    <span className="example">
      <ThaiText text={thai} className="ex-thai" />
      <SpeakButton text={thai} label={`Kuuntele ${w.rom}`} />
      <span className="small muted">
        {w.rom} · {w.fi}
      </span>
    </span>
  )
}

function RuleBox({ rule }: { rule: ToneRule }) {
  return (
    <div className="rule">
      <div className="rule-head">
        <b>
          <RichText text={rule.when} />
        </b>
        <span>→</span>
        <ToneTag tone={rule.tone} />
      </div>
      {rule.same && <div className="small muted">{rule.same}</div>}
      {rule.words.map((t) => (
        <WordLine key={t} thai={t} />
      ))}
    </div>
  )
}

/** The five tones: how each moves, how it sounds, how the reading marks it, one word. */
function FiveTones() {
  return (
    <div className="stack" style={{ gap: 8 }}>
      {TONES.map((t) => {
        const w = wordOf(t.word)
        return (
          <div key={t.tone} className="rule tone-intro">
            <div className="rule-head">
              <ToneTag tone={t.tone} />
              <span className="accent">{t.accent}</span>
            </div>
            <div className="small muted">{t.sound}</div>
            <span className="example">
              <ThaiText text={t.word} />
              <SpeakButton text={t.word} label={`Kuuntele ${w.rom}`} />
              <span className="small muted">
                {w.rom} · {w.fi}
              </span>
            </span>
          </div>
        )
      })}
    </div>
  )
}

/** The four tone marks with their names; in the middle class they give four tones in order. */
function FourMarks() {
  return (
    <div className="marks">
      {TONE_MARKS.map((m, i) => (
        <div key={m.mark} className="rule mark-row">
          <span className="muted">{i + 1}.</span>
          <ThaiText text={`◌${m.mark}`} className="mark-sign" />
          <span>
            <ThaiText text={m.name} /> {m.rom}
          </span>
          <SpeakButton text={m.name} label={`Kuuntele ${m.rom}`} />
        </div>
      ))}
    </div>
  )
}

function Page({ page }: { page: TonePage }) {
  return (
    <div className="card stack">
      <h2>
        <RichText text={page.heading} />
      </h2>
      {page.cls && (
        <div>
          <ClassTag cls={page.cls} long />
        </div>
      )}
      {page.paragraphs.map((p) => (
        <p key={p}>
          <RichText text={p} />
        </p>
      ))}
      {page.show === 'tones' && <FiveTones />}
      {page.show === 'marks' && <FourMarks />}
      {page.show === 'shift' && <ShiftTable />}
      {page.rules && (
        <div className="stack" style={{ gap: 10 }}>
          {page.rules.map((r) => (
            <RuleBox key={r.when} rule={r} />
          ))}
        </div>
      )}
      {page.after?.map((p) => (
        <p key={p} className="small muted">
          <RichText text={p} />
        </p>
      ))}
    </div>
  )
}

export function ToneLessonPage({ lesson }: { lesson: AnyLesson }) {
  const lessonsDone = useAppState((s) => s.lessonsDone)
  const tonesPassed = useAppState((s) => s.tonesPassed)
  const [opened, setOpened] = useState(false)
  const lock = lockedBy(lesson, { lessonsDone, tonesPassed })
  const { pages, summary } = TONE_LESSON_BY_ID.get(lesson.id)!

  if (lock && !opened) {
    return (
      <div className="page">
        <div className="topbar">
          <BackLink to={`oppitunnit?osa=${FAMILY_SLUG.tone}`} />
          <h1>{lesson.title}</h1>
        </div>
        <LockedToneLesson lock={lock} onOpen={() => setOpened(true)} />
      </div>
    )
  }

  // A one-glance reminder of the rules just taught.
  const doneItems = summary ? (
    <div className="rule-summary">
      {summary.map((s) => (
        <div key={s}>
          <RichText text={s} />
        </div>
      ))}
    </div>
  ) : (
    <div className="rule-summary">
      {pages.flatMap((p) =>
        (p.rules ?? []).map((r) => (
          <div key={`${p.heading}${r.when}`}>
            <RichText text={r.when} /> → <ToneIcon tone={r.tone} /> <b>{TONE_LONG_FI[r.tone]}</b>
          </div>
        )),
      )}
    </div>
  )
  return <LessonShell lesson={lesson} pages={pages.map((p) => <Page key={p.heading} page={p} />)} doneItems={doneItems} />
}
