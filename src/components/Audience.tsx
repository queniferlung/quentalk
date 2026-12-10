import { useState, type CSSProperties } from 'react'

/** Instagram audience insights for @queniferlung, last 28 days (Nov 12 – Dec 10, 2026). */
const KPIS = [
  { value: '95%', label: 'of views from non-followers' },
  { value: '99%', label: 'of interactions from Reels' },
  { value: '+1,573', label: 'new followers' },
  { value: '7,461', label: 'profile visits' },
]
/** Among the 70% of followers whose gender Instagram has recorded */
const GENDER = [
  { label: 'Female', pct: 57.4 },
  { label: 'Male', pct: 42.6 },
]
const AGE = [
  { label: '13–17', pct: 2.2 },
  { label: '18–24', pct: 41.3 },
  { label: '25–34', pct: 41.7 },
  { label: '35–44', pct: 10.0 },
  { label: '45–54', pct: 2.9 },
  { label: '55–64', pct: 1.2 },
  { label: '65+', pct: 0.7 },
]
const COUNTRIES = [
  { label: 'United States', pct: 27.0 },
  { label: 'Canada', pct: 13.0 },
  { label: 'India', pct: 9.8 },
  { label: 'United Kingdom', pct: 5.5 },
  { label: 'Hong Kong', pct: 4.0 },
]
// Instagram lists a second "London" (1.8%) under another location ID; it is left out rather than shown twice
const CITIES = [
  { label: 'London', pct: 4.1 },
  { label: 'Hong Kong', pct: 4.0 },
  { label: 'New York', pct: 3.8 },
  { label: 'Toronto', pct: 2.1 },
]
const SLOTS = ['12am', '3am', '6am', '9am', '12pm', '3pm', '6pm', '9pm']
const SLOT_NAMES = ['12–3am', '3–6am', '6–9am', '9am–12pm', '12–3pm', '3–6pm', '6–9pm', '9pm–12am']
/** Average followers online, by day (Mon–Sun) and 3-hour window */
const ACTIVE: [string, number[]][] = [
  ['Mon', [3331, 3990, 4781, 4704, 4269, 3987, 3929, 3525]],
  ['Tue', [3249, 3928, 4692, 4637, 4211, 3938, 3878, 3479]],
  ['Wed', [3163, 3825, 4634, 4581, 4157, 3850, 3781, 3417]],
  ['Thu', [3215, 3860, 4652, 4613, 4200, 3902, 3816, 3435]],
  ['Fri', [3265, 3870, 4703, 4675, 4201, 3879, 3803, 3546]],
  ['Sat', [3285, 3669, 4562, 4663, 4217, 3857, 3803, 3584]],
  ['Sun', [3320, 3652, 4518, 4662, 4221, 3928, 3879, 3506]],
]
const DAY_NAMES: Record<string, string> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' }

/** quiet: named in the key without its percentage */
type Part = { label: string; pct: number; quiet?: boolean }

/** Pie slices, one grey each, darkest first */
const PIE_SHADES = ['#111', '#6b6b6b', '#a8a8a8', '#d4d4d4']

/** A pie chart with its key underneath. `order` picks the parts named one by one; the rest share one "Other" slice. */
function Pie({ title, note, parts, order }: { title: string; note?: string; parts: Part[]; order?: number[] }) {
  const named = order ?? parts.map((_, i) => i)
  const rest = parts.filter((_, i) => !named.includes(i))
  const slices: Part[] = named.map((i) => parts[i])
  if (rest.length) slices.push({ label: 'Other', pct: Math.round(rest.reduce((t, p) => t + p.pct, 0) * 10) / 10 })
  const total = slices.reduce((t, p) => t + p.pct, 0)
  const R = 50
  const point = (a: number) => `${(R + R * Math.cos(a)).toFixed(2)} ${(R + R * Math.sin(a)).toFixed(2)}`
  // each slice starts where the ones before it end, from 12 o'clock, clockwise
  const turn = (upTo: number) => -Math.PI / 2 + (slices.slice(0, upTo).reduce((t, p) => t + p.pct, 0) / total) * Math.PI * 2
  const paths = slices.map((p, i) => {
    const from = turn(i)
    const to = turn(i + 1)
    const d = `M${R} ${R} L${point(from)} A${R} ${R} 0 ${to - from > Math.PI ? 1 : 0} 1 ${point(to)} Z`
    return <path key={p.label} d={d} fill={PIE_SHADES[i % PIE_SHADES.length]} />
  })
  return (
    <div className="aud-block">
      <h3 className="aud-h">
        {title}
        {note && <span className="aud-note">{note}</span>}
      </h3>
      <svg
        className="aud-pie"
        viewBox="0 0 100 100"
        role="img"
        aria-label={`${title}: ${slices.map((p) => `${p.label} ${p.pct}%`).join(', ')}`}
      >
        {paths}
      </svg>
      <ul className="aud-key">
        {slices.map((p, i) => (
          <li key={p.label} title={p.label === 'Other' ? rest.map((r) => `${r.label} ${r.pct}%`).join(', ') : undefined}>
            <i style={{ background: PIE_SHADES[i % PIE_SHADES.length] }} />
            {p.label} {!p.quiet && <b>{p.pct}%</b>}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** A short ranked list with a hairline bar under each row, scaled to the first row */
function Ranked({ title, rows }: { title: string; rows: Part[] }) {
  const top = rows[0].pct
  return (
    <div className="aud-block">
      <h3 className="aud-h">{title}</h3>
      <ol className="aud-rank">
        {rows.map((r) => (
          <li key={r.label} style={{ '--w': `${(r.pct / top) * 100}%` } as CSSProperties}>
            <span>{r.label}</span>
            <b>{r.pct}%</b>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Activity() {
  const all = ACTIVE.flatMap(([, v]) => v)
  const lo = Math.min(...all)
  const hi = Math.max(...all)
  const [peakDay, peakVals] = ACTIVE.find(([, v]) => v.includes(hi))!
  const peakSlot = peakVals.indexOf(hi)
  return (
    <div className="aud-block">
      <div className="aud-heat" role="img" aria-label={`Busiest: ${DAY_NAMES[peakDay]} ${SLOT_NAMES[peakSlot]}, ${hi.toLocaleString('en-US')} followers online`}>
        <span />
        {SLOTS.map((s) => (
          <span key={s} className="aud-heat-x">
            {s}
          </span>
        ))}
        {ACTIVE.map(([day, vals]) => [
          <span key={day} className="aud-heat-y">
            {day}
          </span>,
          ...vals.map((v, i) => (
            <span
              key={day + i}
              className={`aud-heat-cell ${v === hi ? 'is-peak' : ''}`}
              style={{ opacity: 0.12 + 0.88 * ((v - lo) / (hi - lo)) }}
              title={`${DAY_NAMES[day]} ${SLOT_NAMES[i]}: ${v.toLocaleString('en-US')} online`}
            />
          )),
        ])}
      </div>
      <p className="aud-peak">
        Busiest <b>{DAY_NAMES[peakDay]} {SLOT_NAMES[peakSlot]}</b>
      </p>
    </div>
  )
}

const TABS = ['Location', 'Audience', "Followers' active times"] as const

/** Audience insights: one tab at a time, then four headline numbers below. */
/** `printAll`: the PDF export is being made, so every tab is shown, one after another */
export default function Audience({ printAll = false }: { printAll?: boolean }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS[0])
  return (
    <div className="aud">
      <div className="aud-tabs" role="tablist" aria-label="Audience details">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      {(printAll ? TABS : [tab]).map((t) => (
        <div key={t} className="aud-panel" role="tabpanel" aria-label={t}>
          {printAll && <h3 className="aud-print-title">{t}</h3>}
          {t === 'Audience' && (
            <div className="aud-cols">
              <Pie title="Gender" note="70% reporting" parts={GENDER} />
              <Pie title="Age" parts={AGE} order={[1, 2, 3]} />
            </div>
          )}
          {t === 'Location' && (
            <div className="aud-cols">
              <Ranked title="Countries" rows={COUNTRIES} />
              <Ranked title="Cities" rows={CITIES} />
            </div>
          )}
          {t === "Followers' active times" && <Activity />}
        </div>
      ))}
      <p className="aud-range aud-range-below">Last 28 days</p>
      <dl className="aud-kpis">
        {KPIS.map((k) => (
          <div key={k.label}>
            <dt>{k.value}</dt>
            <dd>{k.label}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
