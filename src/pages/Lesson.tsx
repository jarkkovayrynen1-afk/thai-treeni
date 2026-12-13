import { useEffect, useState, type ReactNode } from 'react'
import { BackLink, ClassTag, Letter, RichText, SpeakButton, TermLine, ThaiText, ToneMarkNote } from '../components/common'
import { FAMILY_SLUG } from '../useFamily'
import { LetterCard } from '../components/LetterCard'
import { VowelCard, VowelFormText } from '../components/VowelCard'
import { CONSONANTS, FINAL_SOUNDS } from '../data/consonants'
import { HO_NAM_TERM, INTROS, LESSON_BY_ID, LIVE_DEAD_TERM, MNEMONIC, READING_LESSON, READING_RULES, VOWEL_LESSON_BY_ID, type ClassIntro } from '../data/lessons'
import { FINAL_LABEL } from '../i18n/fi'
import { wordOf } from '../drills/questions'
import { ALL_LESSONS, FAMILY_MIX, nextReadingLesson, resolvePool, type AnyLesson } from '../progress'
import { href } from '../router'
import { markLessonDone, useAppState } from '../storage/store'
import { LiveDeadExplanation } from './Drill'

/** Steps through `pages`, then a "done" page that unlocks the lesson's items for drills. */
function LessonShell({ lesson, pages, doneItems }: { lesson: AnyLesson; pages: ReactNode[]; doneItems: ReactNode }) {
  const [step, setStep] = useState(0)
  const steps = pages.length + 1
  const isDone = step === steps - 1
  useEffect(() => {
    if (isDone) markLessonDone(lesson.id)
  }, [lesson.id, isDone])

  const next = ALL_LESSONS[ALL_LESSONS.indexOf(lesson) + 1]
  const drill = FAMILY_MIX[lesson.family]
  const pool = `lesson:${lesson.id}`
  // Syllable drills open only once enough letters and vowels have been taught.
  const lessonsDone = useAppState((s) => s.lessonsDone)
  const closed = lesson.family === 'syllable' && !resolvePool(pool, [...lessonsDone, lesson.id], 'syllable').length
  const opens = closed ? nextReadingLesson(lessonsDone) : undefined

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
        <div className="card stack" style={{ textAlign: 'center' }}>
          <h2>Oppitunti käyty!</h2>
          {doneItems}
          {opens ? (
            <>
              <p className="muted">Harjoitus aukeaa, kun olet käynyt läpi vielä muutaman kirjaimen ja vokaalin. Siinä kysytään vain tavuja, jotka osaat jo lukea.</p>
              <a className="btn primary block" href={href(`oppitunti/${opens.id}`)}>
                Seuraavaksi: {opens.title}
              </a>
            </>
          ) : (
            <>
              <p className="muted">Nämä ovat nyt mukana harjoituksissa. Harjoittele heti, niin ne jäävät mieleen.</p>
              <a className="btn primary block" href={href('harjoitus', { drill, mode: 'calm', pool })}>
                Harjoittele näitä
              </a>
            </>
          )}
          {next && !opens && (
            <a className="btn block" href={href(`oppitunti/${next.id}`)}>
              Seuraava: {next.title}
            </a>
          )}
        </div>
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

function IntroCard({ intro, tag }: { intro: ClassIntro; tag?: ReactNode }) {
  return (
    <div className="card stack">
      <h2>
        {tag} <RichText text={intro.heading} />
      </h2>
      {intro.term && <TermLine term={intro.term} />}
      {intro.paragraphs.map((p) => (
        <p key={p}>
          <RichText text={p} />
        </p>
      ))}
      {intro.classLine && (
        <p>
          <RichText text={intro.classLine} /> {tag}
        </p>
      )}
      {intro.honam && <HoNamDemo />}
    </div>
  )
}

/** ห นำ shown, not just told: silent ห + sonorant, a minimal pair, three examples. */
function HoNamDemo() {
  const word = (thai: string) => {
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
  return (
    <div className="stack">
      <h2>
        <RichText text="Äänetön ห" />
      </h2>
      <TermLine term={HO_NAM_TERM} />
      <p>
        <RichText text="Äänetön ห laitetaan matalan luokan kirjaimen eteen (ง ญ น ม ย ร ล ว). ห:ta ei lausuta, mutta se saa tavun käyttäytymään kuin korkea luokka – jolloin tooni muuttuu." />
      </p>
      <div className="honam-eq" aria-label="ห plus ม on หม">
        <span>
          <span className="th letter high silent">ห</span>
          <span className="label">äänetön · ▲ korkea</span>
        </span>
        <span>+</span>
        <span>
          <Letter char="ม" />
          <span className="label">m · ▼ matala</span>
        </span>
        <span>→</span>
        <span>
          <span className="th">
            <span className="letter high silent">ห</span>
            <span className="letter low">ม</span>
          </span>
          <span className="label">luetaan m · ▲ korkea</span>
        </span>
      </div>
      <p className="small muted">Ääriviivalla piirretty kirjain on äänetön. Sen väri kertoo silti luokan – tässä korkean.</p>
      <div className="honam-pair">
        <div>
          <ThaiText text="มา" className="ex-thai" /> maa
          <div className="small muted">tulla · keskitooni</div>
        </div>
        <div>
          <ThaiText text="หมา" className="ex-thai" /> mǎa
          <div className="small muted">koira · nouseva tooni</div>
        </div>
      </div>
      <div className="examples">
        {word('หมา')}
        {word('หนู')}
        {word('หลาย')}
      </div>
    </div>
  )
}

export function LessonPage({ id }: { id: string }) {
  const lesson = ALL_LESSONS.find((l) => l.id === id)
  if (!lesson) {
    return (
      <div className="page">
        <p>Oppituntia ei löytynyt.</p>
        <a href={href('oppitunnit')}>Oppitunnit</a>
      </div>
    )
  }
  if (lesson.family === 'vowel') return <VowelLesson lesson={lesson} />
  if (lesson.id === READING_LESSON.id) return <ReadingLesson lesson={lesson} />
  if (lesson.family === 'syllable') return <LiveDeadLesson lesson={lesson} />
  return <ConsonantLesson lesson={lesson} />
}

function ConsonantLesson({ lesson }: { lesson: AnyLesson }) {
  const l = LESSON_BY_ID.get(lesson.id)!
  const intro = INTROS[l.id]
  const mnemonic = l.cls === 'mid' || l.cls === 'high' ? MNEMONIC[l.cls] : undefined
  const pages = [
    ...(intro
      ? [
          <div key="intro" className="stack">
            <IntroCard intro={intro} tag={<ClassTag cls={l.cls} />} />
            {mnemonic && (
              <div className="mnemonic" style={{ borderColor: `var(--${l.cls})` }}>
                <ThaiText text={mnemonic.thai} className="mn-thai" />
                <div className="small">{mnemonic.rom}</div>
                <div className="small muted">{mnemonic.fi}</div>
                <ToneMarkNote texts={[mnemonic.thai]} compact />
              </div>
            )}
          </div>,
        ]
      : []),
    ...l.letters.map((ch) => <LetterCard key={ch} char={ch} />),
  ]
  const doneItems = (
    <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center', gap: '0 8px', fontSize: '2.6rem' }}>
      {l.letters.map((ch) => (
        <Letter key={ch} char={ch} />
      ))}
    </div>
  )
  return <LessonShell lesson={lesson} pages={pages} doneItems={doneItems} />
}

function VowelLesson({ lesson }: { lesson: AnyLesson }) {
  const l = VOWEL_LESSON_BY_ID.get(lesson.id)!
  const pages = [...(l.intro ? [<IntroCard key="intro" intro={l.intro} />] : []), ...l.forms.map((f) => <VowelCard key={f} id={f} />)]
  const doneItems = (
    <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center', gap: '4px 16px', fontSize: '2rem' }}>
      {l.forms.map((f) => (
        <VowelFormText key={f} id={f} />
      ))}
    </div>
  )
  return <LessonShell lesson={lesson} pages={pages} doneItems={doneItems} />
}

/** Rules for reading whole words: clusters, ◌์, silent ร and อ. One page per rule. */
function ReadingLesson({ lesson }: { lesson: AnyLesson }) {
  const pages = READING_RULES.map((rule) => (
    <div key={rule.heading} className="card stack">
      <h2>
        <RichText text={rule.heading} />
      </h2>
      {rule.term && <TermLine term={rule.term} />}
      {rule.paragraphs.map((p) => (
        <p key={p}>
          <RichText text={p} />
        </p>
      ))}
      <div className="stack" style={{ gap: 10 }}>
        {rule.words.map(({ thai, note }) => {
          const w = wordOf(thai)
          return (
            <div key={thai} className="rule">
              <span className="example">
                <ThaiText text={thai} className="ex-thai" />
                <SpeakButton text={thai} label={`Kuuntele ${w.rom}`} />
                <span className="small muted">
                  {w.rom} · {w.fi}
                </span>
              </span>
              {note && (
                <p className="small">
                  <RichText text={note} />
                </p>
              )}
            </div>
          )
        })}
      </div>
      <ToneMarkNote texts={rule.words.map((w) => w.thai)} />
    </div>
  ))
  const doneItems = (
    <div style={{ fontSize: '1.4rem' }}>
      <ThaiText text="ปลา · สัตว์ · ทราย · อยู่" />
    </div>
  )
  return <LessonShell lesson={lesson} pages={pages} doneItems={doneItems} />
}

const STOPS = new Set(['k', 't', 'p'])

function LiveDeadLesson({ lesson }: { lesson: AnyLesson }) {
  const examples = (words: string[]) => (
    <div className="stack" style={{ gap: 10 }}>
      {words.map((w) => (
        <div key={w} className="rule">
          <LiveDeadExplanation thai={w} />
        </div>
      ))}
    </div>
  )
  const pages = [
    <div key="why" className="card stack">
      <h2>
        Elävä ja kuollut tavu
      </h2>
      <TermLine term={LIVE_DEAD_TERM} />
      <p>Tavun tooni (sävelkulku: keski, matala, laskeva, korkea tai nouseva) ratkeaa kolmesta asiasta: alkukonsonantin luokka, toonimerkki – ja onko tavu elävä vai kuollut.</p>
      <p>Elävä tavu loppuu ääneen, jota voi venyttää. Kuollut tavu loppuu lyhyeen vokaaliin tai katkeaa k-, t- tai p-ääneen.</p>
      <p>Näissä harjoituksissa jokainen sana on yksi tavu, joten sinun ei tarvitse etsiä tavujen rajoja.</p>
      <div className="rule live">
        <b>Elävä</b>
        <br />
        pitkä vokaali lopussa, tai loppuäänne -ng, -n, -m, -i tai -o
      </div>
      <div className="rule dead">
        <b>Kuollut</b>
        <br />
        lyhyt vokaali lopussa, tai loppuäänne -k, -t tai -p
      </div>
    </div>,
    <div key="live" className="card stack">
      <h2>Elävä tavu</h2>
      <p className="small muted">Pitkä vokaali tai soiva loppu.</p>
      {examples(['ตา', 'กิน', 'แมว', 'ลม'])}
    </div>,
    <div key="dead" className="card stack">
      <h2>Kuollut tavu</h2>
      <p className="small muted">Lyhyt vokaali tai katkeava loppu -k, -t, -p.</p>
      {examples(['จะ', 'ปาก', 'เด็ก', 'รถ'])}
    </div>,
    <div key="special" className="card stack">
      <h2>Erikoisvokaalit ovat aina eläviä</h2>
      <p>
        <VowelFormText id="am" />, <VowelFormText id="ai-malai" />, <VowelFormText id="ai-muan" /> ja <VowelFormText id="ao" /> ovat lyhyitä, mutta päättyvät m-, i- tai
        o-ääneen – siksi tavu on elävä.
      </p>
      {examples(['ดำ', 'ใจ', 'เอา'])}
      <p className="small muted">
        <RichText text="Toonimerkki (◌่ ◌้ ◌๊ ◌๋) ei vaikuta siihen, onko tavu elävä vai kuollut." />
      </p>
    </div>,
    <div key="finals" className="card stack">
      <h2>Loppukonsonanttien kahdeksan ryhmää</h2>
      <p className="small muted">Lopussa monta kirjainta ääntyy samoin. Ylimmät kolme ryhmää tekevät tavusta kuolleen.</p>
      <div className="final-groups">
        {FINAL_SOUNDS.map((f) => (
          <FinalGroup key={f} final={f} dead={STOPS.has(f)} />
        ))}
      </div>
    </div>,
  ]
  const doneItems = (
    <p>
      <b>Elävä:</b> pitkä vokaali tai -ng -n -m -i -o
      <br />
      <b>Kuollut:</b> lyhyt vokaali tai -k -t -p
    </p>
  )
  return <LessonShell lesson={lesson} pages={pages} doneItems={doneItems} />
}

function FinalGroup({ final, dead }: { final: (typeof FINAL_SOUNDS)[number]; dead: boolean }) {
  const letters = CONSONANTS.filter((c) => c.final === final && c.freq !== 'obsolete')
  return (
    <>
      <span>
        <b>{FINAL_LABEL[final]}</b> <span className="small" style={{ color: dead ? 'var(--muted)' : 'var(--ok)' }}>{dead ? 'kuollut' : 'elävä'}</span>
      </span>
      <span className="g">
        {letters.map((c) => (
          <span key={c.char} style={{ opacity: c.freq === 'common' ? 1 : 0.5 }}>
            <Letter char={c.char} />{' '}
          </span>
        ))}
      </span>
    </>
  )
}
