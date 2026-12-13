import { consonant, CONSONANTS, HO_NAM_SONORANTS, letterNameRom, spokenName } from '../data/consonants'
import { WORDS } from '../data/words'
import { analyzeSpelling } from '../engine/spelling'
import { FINAL_HINT, SOUND_HINT } from '../data/lessons'
import { FINAL_LABEL, initialLabel } from '../i18n/fi'
import { ClassTag, Letter, RichText, SpeakButton, ThaiText, ToneMarkNote } from './common'

const FREQ_FI = { common: '', rare: 'harvinainen', obsolete: 'vanhentunut – ei käytössä' } as const

/** Everything about one consonant, as shown in lessons and in the alphabet table. */
export function LetterCard({ char }: { char: string }) {
  const c = consonant(char)
  // High ↔ low paired letters share a sound; showing the twin is the key to the low class.
  const twins = c.cls === 'mid' ? [] : CONSONANTS.filter((x) => x.cls !== c.cls && x.cls !== 'mid' && x.initial === c.initial && x.freq !== 'obsolete')
  const honam = HO_NAM_SONORANTS.includes(char) ? WORDS.find((w) => w.leader === 'ห' && analyzeSpelling(w.thai).initial === char) : undefined
  return (
    <div className="card letter-card">
      <div className="row" style={{ justifyContent: 'center' }}>
        <ClassTag cls={c.cls} letter={char} />
        {c.freq !== 'common' && <span className="badge">{FREQ_FI[c.freq]}</span>}
      </div>
      <Letter char={char} className="big" />
      <div className="stack" style={{ gap: 4, alignItems: 'center' }}>
        <div className="row">
          <ThaiText text={`${char} ${c.name}`} className="name" />
          <SpeakButton text={spokenName(c)} />
        </div>
        <div className="muted">
          {letterNameRom(c)} · ”{c.nameFi}”
        </div>
        {c.name.includes('์') && (
          <span className="small muted">
            Nimen viimeinen kirjain <span className={`th letter ${consonant(c.name[c.name.indexOf('์') - 1]).cls} silent`}>{c.name[c.name.indexOf('์') - 1]}</span> on äänetön: merkki ◌์
            vaientaa sen.
          </span>
        )}
        <ToneMarkNote texts={[c.name, c.usage ?? '']} />
      </div>
      <div className="facts">
        <div className="fact">
          <div className="k">Tavun alussa</div>
          <div className="v">{initialLabel(c.initial)}</div>
          <div className="h">{c.initialNote ?? SOUND_HINT[c.initial]}</div>
        </div>
        <div className="fact">
          <div className="k">Tavun lopussa</div>
          <div className="v">{c.final ? FINAL_LABEL[c.final] : '—'}</div>
          <div className="h">{c.final ? FINAL_HINT[c.final] : 'ei voi olla loppukonsonantti'}</div>
        </div>
      </div>
      {c.usage && (
        <p className="small muted">
          <RichText text={c.usage} />
        </p>
      )}
      {honam && (
        <div className="small muted">
          <RichText text="ห นำ (hɔ̌ɔ nam):" /> <span className="th letter high silent">ห</span>
          <Letter char={char} /> → <ThaiText text={honam.thai} /> {honam.rom} ({honam.fi}) – äänetön ห tekee tavusta korkean luokan.
        </div>
      )}
      {twins.length > 0 && (
        <div className="small muted">
          Sama äänne, {c.cls === 'high' ? 'matala' : 'korkea'} luokka:{' '}
          <span style={{ fontSize: '1.5rem' }}>
            {twins.map((t) => (
              <span key={t.char}>
                <Letter char={t.char} />{' '}
              </span>
            ))}
          </span>
        </div>
      )}
    </div>
  )
}
