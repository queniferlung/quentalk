import { useState } from 'react'
import { TIERS, type Tier } from './BrandRates'

/**
 * Reel estimate for the rate card chosen above: the base covers up to 25,000 views, then +$50 for
 * every further 10,000 views (pro-rated, counted 30 days after posting), capped at $2,500 per Reel.
 * UGC has no view bonus.
 */
const INCLUDED = 25_000
const PER_10K = 50
const CAP = 2_500

const bonusOf = (views: number) => (Math.max(0, views - INCLUDED) / 10_000) * PER_10K
const totalOf = (t: Tier, views: number) => (t.bonus ? Math.min(CAP, t.base + bonusOf(views)) : t.base)
const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US')

/** Example view counts: clicking one puts it in the calculator; their prices follow the chosen card */
const EXAMPLES = [25_000, 50_000, 100_000, 250_000]

export default function ReelEstimate({
  selected,
  onSelect,
  initialViews = '48072',
}: {
  selected: Tier['id']
  onSelect: (id: Tier['id']) => void
  initialViews?: string
}) {
  const tier = TIERS.find((t) => t.id === selected)!
  const [views, setViews] = useState(initialViews)
  const n = Math.max(0, parseInt(views, 10) || 0)
  const bonus = bonusOf(n)
  const breakdown = !tier.bonus
    ? 'flat, no view bonus'
    : bonus === 0
      ? `${money(tier.base)} base`
      : tier.base + bonus >= CAP
        ? `${money(tier.base)} base + bonus · capped`
        : `${money(tier.base)} base + ${money(bonus)} bonus`

  return (
    <div className="bonus">
      <div className="bonus-two">
        <div className="bonus-panel bonus-calc">
          <h3 className="bonus-title">View Bonus Estimate</h3>
          {/* the same choice as the rate cards above: changing either changes both */}
          <label htmlFor="est-tier">Tier</label>
          <select id="est-tier" value={selected} onChange={(e) => onSelect(e.target.value as Tier['id'])}>
            {TIERS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} — ${t.base}
                {t.bonus ? ' base' : ''}
              </option>
            ))}
          </select>
          <label htmlFor="est-views">Views at 30 days</label>
          <input
            id="est-views"
            type="number"
            inputMode="numeric"
            min={0}
            step={1000}
            placeholder="e.g. 50000"
            value={views}
            disabled={!tier.bonus}
            onChange={(e) => setViews(e.target.value)}
          />
          <div className="bonus-result" aria-live="polite">
            <div>
              <small>Total</small>
              <span>{breakdown}</span>
            </div>
            <strong>{money(totalOf(tier, n))}</strong>
          </div>
        </div>
        <div className="bonus-panel">
          <h4>Base covers 25,000 views</h4>
          <p>+$50 per 10,000 more, counted 30 days after sharing to feed. Cap $2,500.</p>
          <div className="bonus-examples">
            {EXAMPLES.map((v) => (
              <button key={v} type="button" aria-pressed={tier.bonus && n === v} onClick={() => setViews(String(v))} disabled={!tier.bonus}>
                <span>{v.toLocaleString('en-US')} views</span>
                <strong>{money(totalOf(tier, v))}</strong>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
