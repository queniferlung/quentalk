/** Brand rates: four equal cards in one row, each a name, a price, one line and one tag. */
const TIERS: { name: string; price: string; per: string; line?: string; tag: string; featured?: boolean; quiet?: boolean }[] = [
  { name: 'Brand partnership', price: '$750', per: 'Reel', line: 'Collab post to my followers', tag: '+ view bonus', featured: true },
  { name: 'Trial Reel', price: '$450', per: 'Reel', line: 'Non-followers first, my feed after 72 hours', tag: '+ view bonus' },
  { name: 'A/B test', price: '$950', per: '3 trial Reels', line: 'Test 3 hooks, the winner goes to my feed', tag: '$317 per Reel' },
  { name: 'UGC', price: '$250', per: 'video', tag: 'No view bonus', quiet: true },
]

export default function BrandRates() {
  return (
    <div className="rates">
      {TIERS.map((t) => (
        <article key={t.name} className={`rates-card ${t.featured ? 'is-featured' : ''}`}>
          <h3 className="rates-name">{t.name}</h3>
          <div className="rates-price">
            <strong>{t.price}</strong>
            <span>/ {t.per}</span>
          </div>
          {t.line && <p className="rates-line">{t.line}</p>}
          <span className={`rates-tag ${t.quiet ? 'is-quiet' : ''}`}>{t.tag}</span>
        </article>
      ))}
    </div>
  )
}
