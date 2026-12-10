import { useLayoutEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../motion'

/** Brand rates: four equal cards in one row, each a name, a price, one line and one tag. */
const TIERS: { name: string; price: string; per: string; line?: string; tag: string; featured?: boolean; quiet?: boolean; badge?: string; revisions: number; darkTag?: boolean }[] = [
  { name: 'Brand partnership', price: '$750', per: 'Reel', line: 'Collab post to my followers', tag: '+ view bonus', featured: true, revisions: 2 },
  { name: 'Trial Reel', price: '$450', per: 'Reel', line: 'Non-followers first, my feed after 72 hours', tag: '+ view bonus', revisions: 2 },
  { name: 'A/B test', price: '$950', per: '3 trial Reels', line: 'Test 3 videos with non-followers, the winner posted on my feed after 72 hours', tag: '$317/Reel', badge: 'Best deal', revisions: 5, darkTag: true },
  { name: 'UGC', price: '$250', per: 'video', tag: 'No view bonus', quiet: true, revisions: 2 },
]

/** Filters above the cards: each puts the cards in its own order (by tier name). Clicking it again goes back. */
const FILTERS = [
  { name: 'Most reach', order: ['A/B test', 'Trial Reel', 'Brand partnership', 'UGC'] },
]

export default function BrandRates() {
  const [filter, setFilter] = useState<string | null>(null)
  const order = FILTERS.find((f) => f.name === filter)?.order ?? TIERS.map((t) => t.name)
  const tiers = order.map((name) => TIERS.find((t) => t.name === name)!)

  // The cards glide from where they were to their new places (measured before and after the change)
  const cards = useRef(new Map<string, HTMLElement>())
  const before = useRef(new Map<string, DOMRect>())
  const choose = (name: string) => {
    before.current = new Map([...cards.current].map(([k, el]) => [k, el.getBoundingClientRect()]))
    setFilter((f) => (f === name ? null : name))
  }
  useLayoutEffect(() => {
    if (!before.current.size || prefersReducedMotion()) return
    for (const [name, el] of cards.current) {
      const was = before.current.get(name)
      if (!was) continue
      const now = el.getBoundingClientRect()
      const dx = was.left - now.left
      const dy = was.top - now.top
      if (!dx && !dy) continue
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
        duration: 900,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      })
    }
    before.current = new Map()
  }, [filter])

  return (
    <>
      <div className="rates-filters" role="group" aria-label="Sort the rates">
        {FILTERS.map((f) => (
          <button key={f.name} type="button" aria-pressed={filter === f.name} onClick={() => choose(f.name)}>
            {f.name}
          </button>
        ))}
      </div>
      <div className="rates">
        {tiers.map((t) => (
          <article
            key={t.name}
            ref={(el) => {
              if (el) cards.current.set(t.name, el)
              else cards.current.delete(t.name)
            }}
            className={`rates-card ${t.featured ? 'is-featured' : ''} ${t.badge ? 'is-outlined' : ''}`}
          >
            {/* a small rounded label sitting on the card's top edge */}
            {t.badge && <span className="rates-badge">{t.badge}</span>}
            <h3 className="rates-name">{t.name}</h3>
            <div className="rates-price">
              <strong>{t.price}</strong>
              <span>/ {t.per}</span>
            </div>
            {t.line && <p className="rates-line">{t.line}</p>}
            <div className="rates-tags">
              <span className={`rates-tag ${t.quiet ? 'is-quiet' : ''} ${t.darkTag ? 'is-dark' : ''}`}>{t.tag}</span>
              <span className="rates-tag">{t.revisions} revisions</span>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}
