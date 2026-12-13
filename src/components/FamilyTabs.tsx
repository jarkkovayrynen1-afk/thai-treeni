import type { Family } from '../progress'
import { href } from '../router'
import { FAMILY_SLUG } from '../useFamily'

const FAMILY_LABEL: Record<Family, string> = { consonant: 'Konsonantit', vowel: 'Vokaalit', syllable: 'Tavut', tone: 'Toonit' }

/** A row of equally wide tabs; the choice lives in the URL (?osa=…) so Back works. */
export function Tabs({ page, current, tabs }: { page: string; current: string; tabs: { slug: string; label: string }[] }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <a key={t.slug} role="tab" aria-selected={t.slug === current} href={href(page, { osa: t.slug })}>
          {t.label}
        </a>
      ))}
    </div>
  )
}

/** Konsonantit / Vokaalit / Tavut / Toonit switcher. */
export function FamilyTabs({ page, current }: { page: string; current: Family }) {
  return (
    <Tabs page={page} current={FAMILY_SLUG[current]} tabs={(Object.keys(FAMILY_LABEL) as Family[]).map((f) => ({ slug: FAMILY_SLUG[f], label: FAMILY_LABEL[f] }))} />
  )
}
