import { consonant, CONSONANT_BY_CHAR } from '../data/consonants'
import type { ThaiTerm } from '../data/lessons'
import type { ConsonantClass } from '../data/types'
import { CLASS_FI, CLASS_LONG_FI, CLASS_SHAPE, LOW_KIND_FI } from '../i18n/fi'
import { href, useRoute } from '../router'
import { type CharRole, rolesFor } from '../engine/roles'
import { missingVoiceHelp, speak, useThaiVoice } from '../speech/speak'
import { useAppState } from '../storage/store'
import { hideToast, showToast, useToast } from '../toast'

/**
 * A consonant in its class colour. `hideClass` shows it neutral — only used while a
 * question is asking for the class itself.
 */
export function Letter({ char, hideClass = false, className = '' }: { char: string; hideClass?: boolean; className?: string }) {
  const cls = consonant(char).cls
  return <span className={`th letter ${hideClass ? 'hidden-class' : cls} ${className}`}>{char}</span>
}

/**
 * Thai text where every consonant is coloured by class. In words the app knows, letters
 * that are not pronounced (the leading ห of ห นำ, letters under ์) are drawn as class-
 * coloured outlines, and อ ว ย that belong to the vowel stay neutral like other vowel signs.
 */
export function ThaiText({ text, hideClass = false, className = '' }: { text: string; hideClass?: boolean; className?: string }) {
  return (
    <span className={`th ${className}`}>
      {text.split(/([^\u0E00-\u0E7F]+)/).map((token, t) =>
        t % 2 ? (
          token
        ) : (
          <ThaiToken key={t} token={token} hideClass={hideClass} />
        ),
      )}
    </span>
  )
}

function ThaiToken({ token, hideClass }: { token: string; hideClass: boolean }) {
  const roles = rolesFor(token)
  const chars = [...token]
  // Group each base character with the combining marks written on it.
  const clusters: { text: string; role: CharRole | null }[] = []
  chars.forEach((ch, i) => {
    if (COMBINING.test(ch) && clusters.length) clusters[clusters.length - 1].text += ch
    else clusters.push({ text: ch, role: roles ? roles[i] : null })
  })
  return (
    <>
      {clusters.map((c, i) => {
        const cons = CONSONANT_BY_CHAR.get(c.text[0])
        if (!cons || hideClass || c.role === 'vowel') return <span key={i}>{c.text}</span>
        // A letter under ◌์ is silent in any word, also ones the app has no roles for.
        const silent = c.role === 'silent' || c.text.includes('\u0E4C')
        return (
          <span key={i} className={`letter ${cons.cls}${silent ? ' silent' : ''}`} title={silent ? 'äänetön' : undefined}>
            {c.text}
          </span>
        )
      })}
    </>
  )
}

/** Thai marks that sit on the preceding letter (vowel signs above/below, tone marks, ์). */
const COMBINING = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/

/**
 * Mixed Finnish + Thai text: the Thai runs get class colours, the rest stays as is.
 * "[\u0E2D]" marks a letter that is part of a vowel there: shown in Thai, but neutral.
 */
export function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(/\[([\u0E00-\u0E7F]+)\]/).map((chunk, j) =>
        j % 2 ? (
          <span key={j} className="th">
            {chunk}
          </span>
        ) : (
          chunk
            .split(/([\u0E00-\u0E7F\u25CC]+(?:[ \u00B7][\u0E00-\u0E7F\u25CC]+)*)/)
            .map((part, i) => (i % 2 ? <ThaiText key={`${j}-${i}`} text={part} /> : part))
        ),
      )}
    </>
  )
}

const TONE_MARK_NAME: Record<string, string> = { '่': 'ไม้เอก máai èek', '้': 'ไม้โท máai too', '๊': 'ไม้ตรี máai dtrii', '๋': 'ไม้จัตวา máai jàt-dtà-waa' }

/**
 * Explains any tone marks in the Thai shown nearby, so a beginner never meets ◌่ ◌้
 * without knowing what they are. Renders nothing when there are none, or once the tone
 * mark lesson (t-2) has been done.
 */
export function ToneMarkNote({ texts, compact = false }: { texts: string[]; compact?: boolean }) {
  const taught = useAppState((s) => s.lessonsDone.includes('t-2'))
  const marks = [...new Set(texts.join('').match(/[่-๋]/g) ?? [])]
  if (!marks.length || taught) return null
  const shown = marks.map((m) => `◌${m}`).join(' ')
  const names = marks.map((m) => TONE_MARK_NAME[m]).join(', ')
  // RichText keeps every Thai bit (◌่, ไม้เอก) inside .th, which gives it room to breathe.
  const text = compact
    ? `${shown} = ${marks.length === 1 ? 'toonimerkki' : 'toonimerkkejä'} – opetellaan myöhemmin.`
    : marks.length === 1
      ? `${shown} kirjaimen yllä on toonimerkki (${names}). Se kertoo, millä toonilla tavu lausutaan – toonimerkit opetellaan myöhemmin.`
      : `${shown} kirjainten yllä ovat toonimerkkejä (${names}). Ne kertovat, millä toonilla tavu lausutaan – toonimerkit opetellaan myöhemmin.`
  return (
    <span className="small muted tone-note">
      <RichText text={text} />
    </span>
  )
}

/** "Thaiksi สระ sà-rà – vokaali 🔊": a Thai name a beginner cannot read yet, with its reading. */
export function TermLine({ term }: { term: ThaiTerm }) {
  return (
    <p className="small muted term">
      Thaiksi <ThaiText text={term.thai} /> <b>{term.rom}</b> – {term.fi} <SpeakButton text={term.speak ?? term.thai} label={`Kuuntele ${term.rom}`} />
    </p>
  )
}

/** `long` says "korkea luokka" instead of "korkea": needed wherever tones are shown too. */
export function ClassTag({ cls, letter, long = false }: { cls: ConsonantClass; letter?: string; long?: boolean }) {
  const kind = letter ? consonant(letter).lowKind : undefined
  return (
    <span className={`class-tag ${cls}`}>
      <span aria-hidden>{CLASS_SHAPE[cls]}</span>
      {(long ? CLASS_LONG_FI : CLASS_FI)[cls]}
      {kind ? ` · ${LOW_KIND_FI[kind]}` : ''}
    </span>
  )
}

/**
 * Plays `text` with the device's Thai voice. Without one it shows 🔇 and, when tapped,
 * explains how to get a Thai voice instead of staying silently hidden.
 */
export function SpeakButton({
  text,
  label = 'Kuuntele',
  showLabel = false,
  onSpeak,
}: {
  text: string
  label?: string
  showLabel?: boolean
  onSpeak?: () => void
}) {
  const voice = useThaiVoice()
  const click = () => {
    if (!voice) return showToast(missingVoiceHelp())
    speak(text, voice)
    onSpeak?.()
  }
  const icon = voice ? '🔊' : '🔇'
  const title = voice ? label : 'Thai-ääni puuttuu'
  return showLabel ? (
    <button type="button" className={`btn ghost ${voice ? '' : 'muted'}`} onClick={click}>
      {icon} {voice ? label : 'Ei thai-ääntä'}
    </button>
  ) : (
    <button type="button" className={`icon-btn ${voice ? '' : 'muted'}`} aria-label={title} title={title} onClick={click}>
      {icon}
    </button>
  )
}

/** The current toast message, if any. */
export function Toast() {
  const message = useToast()
  if (!message) return null
  return (
    <div className="toast" role="status" onClick={hideToast}>
      {message}
    </div>
  )
}

const TABS = [
  { path: '', label: 'Koti', ico: '⌂' },
  { path: 'oppitunnit', label: 'Opi', ico: 'ก' },
  { path: 'harjoittele', label: 'Harjoittele', ico: '◎' },
  { path: 'aakkoset', label: 'Taulukot', ico: '▦' },
  { path: 'tilastot', label: 'Tilastot', ico: '▤' },
]

export function TabBar() {
  const { path } = useRoute()
  const current = path[0] === 'oppitunti' ? 'oppitunnit' : (path[0] ?? '')
  return (
    <div className="tabbar">
      <nav>
        {TABS.map((t) => (
          <a key={t.path} href={href(t.path)} aria-current={current === t.path ? 'page' : undefined}>
            <span className={`ico ${/[\u0E00-\u0E7F]/.test(t.ico) ? 'th' : ''}`} aria-hidden>
              {t.ico}
            </span>
            {t.label}
          </a>
        ))}
      </nav>
    </div>
  )
}

export function BackLink({ to, label = 'Takaisin' }: { to: string; label?: string }) {
  return (
    <a className="icon-btn" href={href(to)} aria-label={label} title={label} style={{ textDecoration: 'none' }}>
      ←
    </a>
  )
}
