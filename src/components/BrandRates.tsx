/** The four rate tiers, shared by the rate cards and the Reel estimate */
export type Tier = {
  id: 'partnership' | 'trial' | 'ab' | 'ugc'
  name: string
  base: number
  per: string
  line?: string
  tag: string
  bonus: boolean
  quiet?: boolean
  badge?: string
  revisions: number
  each?: string
}

export const TIERS: Tier[] = [
  {
    id: 'partnership',
    name: 'Brand partnership',
    base: 750,
    per: 'Reel',
    line: 'Collab post to my followers',
    tag: '+ view bonus',
    bonus: true,
    revisions: 2,
  },
  {
    id: 'trial',
    name: 'Trial Reel',
    base: 580,
    per: 'Reel',
    line: 'Non-followers first\n\nPosted on my feed after 72 hours',
    tag: '+ view bonus',
    bonus: true,
    revisions: 2,
  },
  {
    id: 'ab',
    name: 'A/B test',
    base: 950,
    per: '3 Trial Reels',
    line: 'Test 3 videos with non-followers\n\nBest Reel posted on my feed after 72 hours',
    tag: '+ view bonus, top video only',
    bonus: true,
    badge: 'Best deal',
    revisions: 5,
    each: '$317/Trial Reel',
  },
  {
    id: 'ugc',
    name: 'UGC',
    base: 250,
    per: 'video',
    tag: 'No view bonus',
    bonus: false,
    quiet: true,
    revisions: 2,
  },
]

/** Brand enquiries go here; each tier's "Reach out" opens an email with its own subject line */
const ENQUIRIES = 'queniferlung@gmail.com'
const mailto = (t: Tier) => `mailto:${ENQUIRIES}?subject=${encodeURIComponent(`${t.name} with [brand name]`)}`

/**
 * Brand rates: four equal cards; clicking one selects it (dark) and the Reel estimate follows. Only the
 * selected card shows "Reach out". The cards are clickable boxes rather than buttons, so the link can sit inside.
 */
export default function BrandRates({ selected, onSelect }: { selected: Tier['id']; onSelect: (id: Tier['id']) => void }) {
  return (
    <div className="rates" role="radiogroup" aria-label="Choose a rate">
      {TIERS.map((t) => {
        const on = selected === t.id
        return (
          <div
            key={t.id}
            role="radio"
            tabIndex={0}
            aria-checked={on}
            onClick={() => onSelect(t.id)}
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return
              e.preventDefault()
              onSelect(t.id)
            }}
            className={`rates-card ${on ? 'is-featured' : ''} ${t.badge ? 'is-outlined' : ''}`}
          >
            {/* a small rounded label sitting on the card's top edge */}
            {t.badge && <span className="rates-badge">{t.badge}</span>}
            <span className="rates-name">{t.name}</span>
            <span className="rates-price">
              <strong>${t.base}</strong>
              <span>/ {t.per}</span>
            </span>
            {/* the A/B package's price per Reel, under its price */}
            {t.each && <span className="rates-tag is-dark rates-each">{t.each}</span>}
            {t.line && <span className="rates-line">{t.line}</span>}
            <span className="rates-tags">
              <span className={`rates-tag ${t.quiet ? 'is-quiet' : ''}`}>{t.tag}</span>
              <span className="rates-tag">{t.revisions} revisions</span>
            </span>
            {on && (
              <a className="rates-reach" href={mailto(t)} onClick={(e) => e.stopPropagation()}>
                Reach out
              </a>
            )}
          </div>
        )
      })}
    </div>
  )
}
