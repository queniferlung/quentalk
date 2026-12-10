/** Brand rates: four equal cards in one row, each a name, a price, one line and one tag. */
const TIERS: { name: string; price: string; per: string; line?: string; tag: string; featured?: boolean; quiet?: boolean; badge?: string; revisions: number; each?: string }[] = [
  { name: 'Brand partnership', price: '$750', per: 'Reel', line: 'Collab post to my followers', tag: '+ view bonus', featured: true, revisions: 2 },
  { name: 'Trial Reel', price: '$600', per: 'Reel', line: 'Non-followers first\n\nPosted on my feed after 72 hours', tag: '+ view bonus', revisions: 2 },
  { name: 'A/B test', price: '$950', per: '3 Trial Reels', line: 'Test 3 videos with non-followers\n\nBest Reel posted on my feed after 72 hours', tag: '+ view bonus (top video only)', badge: 'Best deal', revisions: 5, each: '$317/Reel' },
  { name: 'UGC', price: '$250', per: 'video', tag: 'No view bonus', quiet: true, revisions: 2 },
]

export default function BrandRates() {
  return (
    <div className="rates">
      {TIERS.map((t) => (
        <article
          key={t.name}
          className={`rates-card ${t.featured ? 'is-featured' : ''} ${t.badge ? 'is-outlined' : ''}`}
        >
          {/* a small rounded label sitting on the card's top edge */}
          {t.badge && <span className="rates-badge">{t.badge}</span>}
          <h3 className="rates-name">{t.name}</h3>
          <div className="rates-price">
            <strong>{t.price}</strong>
            <span>/ {t.per}</span>
          </div>
          {/* the A/B package's price per Reel, under its price */}
          {t.each && <span className="rates-tag is-dark rates-each">{t.each}</span>}
          {t.line && <p className="rates-line">{t.line}</p>}
          <div className="rates-tags">
            <span className={`rates-tag ${t.quiet ? 'is-quiet' : ''}`}>{t.tag}</span>
            <span className="rates-tag">{t.revisions} revisions</span>
          </div>
        </article>
      ))}
    </div>
  )
}
