/** Brand rates: three tiers as cards (the partnership dark), the A/B package below. */
const TIERS = [
  {
    name: 'Brand partnership',
    pill: 'Collab post',
    price: '$750',
    per: 'Reel',
    bonus: '+ view bonus',
    posted: '@queniferlung, as a collab post',
    get: 'A Reel to my audience',
    featured: true,
  },
  {
    name: 'Trial Reel',
    price: '$450',
    per: 'Reel',
    bonus: '+ view bonus',
    posted: 'As a trial Reel, then my feed after 72 hours as a collab',
    get: 'Seen by non-followers first, then my audience',
  },
  {
    name: 'UGC',
    price: '$250',
    per: 'video',
    bonus: 'No view bonus',
    posted: 'Not posted on my feed',
    get: 'A finished video for your ads and organic',
  },
]

export default function BrandRates() {
  return (
    <div className="rates">
      <div className="rates-grid">
        {TIERS.map((t) => (
          <article key={t.name} className={`rates-card ${t.featured ? 'is-featured' : ''}`}>
            <div className="rates-label">
              <span>{t.name}</span>
              {t.pill && <span className="rates-pill">{t.pill}</span>}
            </div>
            <div className="rates-price">
              <strong>{t.price}</strong>
              <span>/ {t.per}</span>
            </div>
            <div className={`rates-bonus ${t.bonus.startsWith('No') ? 'is-none' : ''}`}>{t.bonus}</div>
            <dl className="rates-rows">
              <dt>Posted on</dt>
              <dd>{t.posted}</dd>
              <dt>You get</dt>
              <dd>{t.get}</dd>
            </dl>
          </article>
        ))}
      </div>

      <article className="rates-card rates-package">
        <div>
          <div className="rates-label">
            <span>A/B test · Trial Reels</span>
            <span className="rates-pill">3 Reels</span>
          </div>
          <div className="rates-price">
            <strong>$950</strong>
            <span>/ package</span>
          </div>
        </div>
        <dl className="rates-rows">
          <dt>You get</dt>
          <dd>3 trial Reels to test 3 hooks, then post the winner on my feed to followers</dd>
          <dt>Saves</dt>
          <dd>$400 on buying three separately ($1,350)</dd>
        </dl>
      </article>

    </div>
  )
}
