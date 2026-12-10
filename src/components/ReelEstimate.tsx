import { useState } from 'react'

/**
 * How the view bonus works, and a Reel estimate (laid out like the Brand Rates sheet): the base
 * covers up to 25,000 views, then +$50 for every further 10,000 views, pro-rated, counted 30 days
 * after posting, capped at $2,500 per Reel.
 */
const INCLUDED = 25_000
const PER_10K = 50
const CAP = 2_500
const AVERAGE_REEL = 48_072

const bonusOf = (views: number) => (Math.max(0, views - INCLUDED) / 10_000) * PER_10K
const totalOf = (base: number, views: number) => Math.min(CAP, base + bonusOf(views))
const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US')

/** Example view counts: clicking one puts it in the calculator; their prices follow the chosen tier */
const EXAMPLES = [25_000, 50_000, 100_000, 250_000]

export default function ReelEstimate() {
  const [base, setBase] = useState(750)
  const [views, setViews] = useState(String(AVERAGE_REEL))
  const n = Math.max(0, parseInt(views, 10) || 0)
  const bonus = bonusOf(n)
  const breakdown =
    bonus === 0
      ? `${money(base)} base · no bonus yet`
      : base + bonus >= CAP
        ? `${money(base)} base + bonus · capped`
        : `${money(base)} base + ${money(bonus)} bonus`

  return (
    <div className="bonus">
      <div className="bonus-head">
        <h2>Reel Price Calculator</h2>
      </div>
      <div className="bonus-two">
        <div className="bonus-panel bonus-calc">
          <label htmlFor="est-tier">Tier</label>
          <select id="est-tier" value={base} onChange={(e) => setBase(Number(e.target.value))}>
            <option value={750}>Brand partnership — $750 base</option>
            <option value={600}>Trial Reel — $600 base</option>
            <option value={950}>A/B test — $950 base (top video only)</option>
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
            onChange={(e) => setViews(e.target.value)}
          />
          <div className="bonus-result" aria-live="polite">
            <div>
              <small>Total</small>
              <span>{breakdown}</span>
            </div>
            <strong>{money(totalOf(base, n))}</strong>
          </div>
          <p className="bonus-hint">
            Average Reel ({AVERAGE_REEL.toLocaleString('en-US')} views) = {money(totalOf(750, AVERAGE_REEL))} on Partnership,{' '}
            {money(totalOf(600, AVERAGE_REEL))} on Trial. Cap $2,500.
          </p>
        </div>
        <div className="bonus-panel">
          <h4>Base covers up to 25,000 views</h4>
          <p>Then +$50 for every additional 10,000 views, pro-rated, counted 30 days after posting. Total capped at $2,500 per Reel.</p>
          <div className="bonus-examples">
            {EXAMPLES.map((v) => (
              <button key={v} type="button" aria-pressed={n === v} onClick={() => setViews(String(v))}>
                <span>{v.toLocaleString('en-US')} views</span>
                <strong>{money(totalOf(base, v))}</strong>
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}
