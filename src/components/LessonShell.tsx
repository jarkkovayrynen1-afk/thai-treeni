import { useEffect, useState, type ReactNode } from 'react'
import { ALL_LESSONS, FAMILY_MIX, nextReadingLesson, resolvePool, type AnyLesson } from '../progress'
import { href } from '../router'
import { markLessonDone, useAppState } from '../storage/store'
import { FAMILY_SLUG } from '../useFamily'
import { BackLink } from './common'
import { NextToneLesson } from './tones'

/** Steps through `pages`, then a "done" page that unlocks the lesson's items for drills. */
export function LessonShell({ lesson, pages, doneItems }: { lesson: AnyLesson; pages: ReactNode[]; doneItems: ReactNode }) {
  const [step, setStep] = useState(0)
  const steps = pages.length + 1
  const isDone = step === steps - 1
  useEffect(() => {
    if (isDone) markLessonDone(lesson.id)
  }, [lesson.id, isDone])
  // Each page starts from its heading, not from where the last one was left.
  // (Braces matter: newer browsers return a promise from scrollTo, which React would take for a clean-up.)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [step])

  const next = ALL_LESSONS[ALL_LESSONS.indexOf(lesson) + 1]
  const drill = FAMILY_MIX[lesson.family]
  const pool = `lesson:${lesson.id}`
  const isTone = lesson.family === 'tone'
  // Syllable and tone drills open only once enough letters and vowels have been taught.
  const lessonsDone = useAppState((s) => s.lessonsDone)
  const closed = (lesson.family === 'syllable' || isTone) && !resolvePool(pool, [...lessonsDone, lesson.id], lesson.family).length
  const opens = closed ? nextReadingLesson(lessonsDone, lesson.family) : undefined

  return (
    <div className="page">
      <div className="topbar">
        <BackLink to={`oppitunnit?osa=${FAMILY_SLUG[lesson.family]}`} />
        <h1>{lesson.title}</h1>
      </div>
      <div className="dots" aria-hidden>
        {Array.from({ length: steps }, (_, i) => (
          <span key={i} className={i === step ? 'on' : ''} />
        ))}
      </div>

      {isDone ? (
        <>
          <div className="card stack" style={{ textAlign: 'center' }}>
            <h2>Oppitunti käyty!</h2>
            {doneItems}
            {opens ? (
              <>
                <p className="muted">Harjoitus aukeaa, kun olet käynyt läpi vielä muutaman oppitunnin. Siinä kysytään vain tavuja, jotka osaat jo lukea.</p>
                <a className="btn primary block" href={href(`oppitunti/${opens.id}`)}>
                  Seuraavaksi: {opens.title}
                </a>
              </>
            ) : (
              <>
                <p className="muted">
                  {isTone
                    ? 'Harjoittele heti: tooni päätellään yksi kysymys kerrallaan, ilman aikarajaa.'
                    : 'Nämä ovat nyt mukana harjoituksissa. Harjoittele heti, niin ne jäävät mieleen.'}
                </p>
                <a className="btn primary block" href={href('harjoitus', { drill, mode: 'calm', pool })}>
                  {isTone ? 'Harjoittele' : 'Harjoittele näitä'}
                </a>
              </>
            )}
            {next && !opens && !isTone && (
              <a className="btn block" href={href(`oppitunti/${next.id}`)}>
                Seuraava: {next.title}
              </a>
            )}
          </div>
          {isTone && !opens && <NextToneLesson />}
        </>
      ) : (
        pages[step]
      )}

      <div className="row" style={{ marginTop: 'auto' }}>
        <button type="button" className="btn" style={{ flex: 1 }} disabled={step === 0} onClick={() => setStep(step - 1)}>
          ← Edellinen
        </button>
        {!isDone && (
          <button type="button" className="btn primary" style={{ flex: 1 }} onClick={() => setStep(step + 1)}>
            {step === steps - 2 ? 'Valmis' : 'Seuraava →'}
          </button>
        )}
      </div>
    </div>
  )
}
