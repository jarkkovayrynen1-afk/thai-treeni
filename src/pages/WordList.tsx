import { useState } from 'react'
import { SpeakButton, ThaiText } from '../components/common'
import { DerivationLine } from '../components/tones'
import { toneStageOf } from '../curriculum'
import { TONE_LESSONS } from '../data/toneLessons'
import { WORDS } from '../data/words'
import { toggleVerified, useAppState } from '../storage/store'

const FILTERS = [
  { id: 'all', label: 'Kaikki' },
  { id: 'open', label: 'Tarkistamattomat' },
  { id: 'done', label: 'Tarkistetut' },
] as const

/** Every word the app asks about, with a tick for the ones the user has checked. */
export function WordList() {
  const verified = useAppState((s) => s.verified)
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all')
  const shown = WORDS.filter((w) => filter === 'all' || verified.includes(w.thai) === (filter === 'done'))

  return (
    <>
      <p className="muted small">
        Kaikki sovelluksen {WORDS.length} sanaa. Kirjoitusasu, lukuohje ja tooni on tarkistettu ohjelmallisesti toisiaan vasten, mutta suomennoksia ei ole tarkistanut kukaan thaita
        osaava. Merkitse sana tarkistetuksi, kun olet varmistanut sen esimerkiksi opettajalta tai sanakirjasta.
      </p>
      <div className="chips" role="group" aria-label="Näytä">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" className="chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>
      <p className="small muted">
        Tarkistettu {verified.length} / {WORDS.length}
      </p>
      {shown.length === 0 && <p className="card">{filter === 'done' ? 'Et ole vielä merkinnyt yhtään sanaa tarkistetuksi.' : 'Kaikki sanat on tarkistettu 🎉'}</p>}
      {TONE_LESSONS.map((l) => {
        const words = shown.filter((w) => toneStageOf(w) === l.id)
        if (!words.length) return null
        return (
          <section key={l.id} className="stack" style={{ gap: 8 }}>
            <h2>{l.title}</h2>
            {words.map((w) => {
              const ok = verified.includes(w.thai)
              return (
                <div key={w.thai} className="card word-row">
                  <div className="word-main">
                    <span className="example">
                      <ThaiText text={w.thai} />
                      <SpeakButton text={w.thai} label={`Kuuntele ${w.rom}`} />
                      <span>
                        {w.rom} · {w.fi}
                      </span>
                    </span>
                    <span className="small muted">
                      <DerivationLine word={w} />
                    </span>
                  </div>
                  <label className="verify">
                    <input type="checkbox" checked={ok} onChange={() => toggleVerified(w.thai)} />
                    <span className="small muted">{ok ? 'tarkistettu' : 'tarkistamaton'}</span>
                  </label>
                </div>
              )
            })}
          </section>
        )
      })}
    </>
  )
}
