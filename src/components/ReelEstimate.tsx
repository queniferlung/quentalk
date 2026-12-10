import { useState, type CSSProperties } from 'react'

/**
 * Reel price estimate: the base covers up to 25,000 views, then +$50 for every further 10,000
 * views (pro-rated, counted 30 days after posting), capped at $2,500 per Reel.
 */
const TIERS = [
  { name: 'Brand partnership', base: 750 },
  { name: 'Trial Reel', base: 450 },
] as const
const INCLUDED = 25_000
const PER_10K = 50
const CAP = 2_500
const MAX_VIEWS = 500_000

const reelPrice = (base: number, views: number) =>
  Math.min(CAP, base + (Math.max(0, views - INCLUDED) / 10_000) * PER_10K)

const EXAMPLES = [
  { views: 25_000, note: 'Partnership' },
  { views: 50_000 },
  { views: 100_000 },
  { views: 339_879, note: '“Identity based love”' },
]

const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US')
const count = (n: number) => Math.round(n).toLocaleString('en-US')

export default function ReelEstimate() {
  const [tier, setTier] = useState(0)
  const [views, setViews] = useState(100_000)
  const base = TIERS[tier].base
  const price = reelPrice(base, views)
  const capped = price >= CAP

  return (
    <div className="est">
      <div className="est-tiers" role="radiogroup" aria-label="Reel type">
        {TIERS.map((t, i) => (
          <button key={t.name} type="button" role="radio" aria-checked={tier === i} onClick={() => setTier(i)}>
            {t.name} <span>{money(t.base)}</span>
          </button>
        ))}
      </div>

      <label className="est-views">
        <span className="est-label">Views after 30 days</span>
        <input
          type="text"
          inputMode="numeric"
          value={count(views)}
          onChange={(e) => {
            const n = parseInt(e.target.value.replace(/\D/g, '') || '0', 10)
            setViews(Math.min(n, 99_999_999))
          }}
        />
      </label>
      <input
        className="est-range"
        type="range"
        min={0}
        max={MAX_VIEWS}
        step={1_000}
        value={Math.min(views, MAX_VIEWS)}
        aria-label="Views after 30 days"
        onChange={(e) => setViews(Number(e.target.value))}
        style={{ '--fill': `${(Math.min(views, MAX_VIEWS) / MAX_VIEWS) * 100}%` } as CSSProperties}
      />

      <div className="est-result" aria-live="polite">
        <span className="est-price">{money(price)}</span>
        <span className="est-sub">{capped ? 'capped at $2,500 per Reel' : `estimated for this ${TIERS[tier].name.toLowerCase()}`}</span>
      </div>

      <ul className="est-examples" aria-label="Examples, brand partnership">
        {EXAMPLES.map((ex) => (
          <li key={ex.views}>
            <button
              type="button"
              onClick={() => {
                setTier(0)
                setViews(ex.views)
              }}
              aria-pressed={tier === 0 && views === ex.views}
            >
              <span>
                {count(ex.views)} views{ex.note ? ` — ${ex.note}` : ''}
              </span>
              <b>{money(reelPrice(TIERS[0].base, ex.views))}</b>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
