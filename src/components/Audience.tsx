import { useState, type CSSProperties } from 'react'

/** Instagram audience insights for @queniferlung, last 28 days (Nov 12 – Dec 10, 2026). */
const KPIS = [
  { value: '95%', label: 'of views from non-followers' },
  { value: '99%', label: 'of interactions from Reels' },
  { value: '+1,573', label: 'new followers' },
  { value: '7,461', label: 'profile visits' },
]
const GENDER = [
  { label: 'Female', pct: 40.1 },
  { label: 'Male', pct: 29.7 },
  { label: 'Not recorded', pct: 30.2, quiet: true },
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
const LANGUAGES = [
  { label: 'English', pct: 81.3 },
  { label: 'Spanish', pct: 4.5 },
  { label: 'Portuguese', pct: 1.9 },
  { label: 'Arabic', pct: 1.9 },
  { label: 'French', pct: 1.6 },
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

/** Greys from ink to pale, for the parts of one bar */
const SHADES = ['#111', '#555', '#8a8a8a', '#b3b3b3', '#cfcfcf', '#dcdcdc', '#e6e6e6']

/** quiet: named in the key without its percentage */
type Part = { label: string; pct: number; quiet?: boolean }

/** One bar split into parts, with the bigger parts named underneath */
function SplitBar({ title, parts, order }: { title: string; parts: Part[]; order?: number[] }) {
  const shown = order ?? parts.map((_, i) => i)
  const named = shown.map((i) => ({ ...parts[i], shade: SHADES[i] }))
  // the small parts not named one by one share one "Other" entry
  const rest = parts.filter((_, i) => !shown.includes(i))
  const restPct = Math.round(rest.reduce((t, p) => t + p.pct, 0) * 10) / 10
  return (
    <div className="aud-block">
      <h3 className="aud-h">{title}</h3>
      <div className="aud-split" role="img" aria-label={`${title}: ${parts.map((p) => `${p.label} ${p.pct}%`).join(', ')}`}>
        {parts.map((p, i) => (
          <span key={p.label} style={{ flexGrow: p.pct, background: SHADES[i] }} title={`${p.label} ${p.pct}%`} />
        ))}
      </div>
      <ul className="aud-key">
        {named.map((p) => (
          <li key={p.label}>
            <i style={{ background: p.shade }} />
            {p.label} {!p.quiet && <b>{p.pct}%</b>}
          </li>
        ))}
        {rest.length > 0 && (
          <li title={rest.map((p) => `${p.label} ${p.pct}%`).join(', ')}>
            <i style={{ background: SHADES[SHADES.length - 1] }} />
            Other <b>{restPct}%</b>
          </li>
        )}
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
      <h3 className="aud-h">When followers are online</h3>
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
        Busiest <b>{DAY_NAMES[peakDay]} {SLOT_NAMES[peakSlot]}</b>, {hi.toLocaleString('en-US')} online. Mornings lead every day.
      </p>
    </div>
  )
}

const TABS = ['Audience', 'Location', 'Activity'] as const

/** Audience insights: four headline numbers, then one tab at a time. */
export default function Audience() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Audience')
  return (
    <div className="aud">
      <p className="aud-range">Last 28 days</p>
      <dl className="aud-kpis">
        {KPIS.map((k) => (
          <div key={k.label}>
            <dt>{k.value}</dt>
            <dd>{k.label}</dd>
          </div>
        ))}
      </dl>
      <div className="aud-tabs" role="tablist" aria-label="Audience details">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      <div className="aud-panel" role="tabpanel" aria-label={tab}>
        {tab === 'Audience' && (
          <div className="aud-cols">
            <div>
              <SplitBar title="Gender" parts={GENDER} />
              <SplitBar title="Age" parts={AGE} order={[1, 2, 3]} />
            </div>
            <Ranked title="Languages" rows={LANGUAGES} />
          </div>
        )}
        {tab === 'Location' && (
          <div className="aud-cols">
            <Ranked title="Countries" rows={COUNTRIES} />
            <Ranked title="Cities" rows={CITIES} />
          </div>
        )}
        {tab === 'Activity' && <Activity />}
      </div>
    </div>
  )
}
