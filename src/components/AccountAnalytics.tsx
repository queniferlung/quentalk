import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../motion'

/**
 * Instagram stat tiles and one line chart, the same numbers as the Instagram section on qthos.co:
 * read live from its data.json, so the two sites always match. Ported from qthos.co's dash.js.
 */
const DATA_URL = 'https://qthos.co/data.json'

/** New followers in the last 28 days, from Instagram's account insights (Dec 10, 2026) */
const NEW_FOLLOWERS_28 = 1573

const NS = 'http://www.w3.org/2000/svg'
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

type Point = { label: string; t?: number; value: number; tipValue?: number; extra?: string }
type Metric = { label: string; value: string; sub: string; unit: string; points: Point[]; markers?: boolean; allLabels?: boolean }
type Data = {
  since: string
  viewsLump: { from: string; to: string; views: number }
  views: [string, number][]
  followers: [string, number][]
  monthly: { month: string; views: number }[]
  lifetimeViews?: number
  lifetimeLabel?: string
  /** Newest totals typed in by hand, newer than the daily tables */
  latest?: { date: string; lifetimeViews: number; followers: number; last28Views?: number }
}

const full = (n: number) => Math.round(n).toLocaleString('en-US')
const short = (n: number) => {
  if (n >= 1e6) return (n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 1) + 'M'
  if (n >= 1e3) return Math.round(n / 1e3) + 'K'
  return String(Math.round(n))
}
const day = (iso: string) => {
  const [, m, d] = iso.split('-').map(Number)
  return MONTHS[m - 1] + ' ' + d
}
const tday = (iso: string) => Date.parse(iso + 'T00:00:00Z') / 864e5

// Round the axis top up to a clean number so the middle gridline is clean too
function niceMax(v: number) {
  const pow = Math.pow(10, Math.floor(Math.log10(v)))
  for (const step of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (step * pow >= v) return step * pow
  return 10 * pow
}

function build(data: Data): Metric[] {
  const { views, followers, viewsLump: lump } = data
  const since = day(data.since)
  // A lifetime total absorbs the early period with no daily data, so the daily rows still add up to it
  const dailyTotal = views.reduce((t, r) => t + r[1], 0)
  const lumpViews = data.lifetimeViews ? Math.max(0, data.lifetimeViews - dailyTotal) : lump.views
  let running = lumpViews
  // No daily views exist for the lump period: its total is shared out in proportion to follower gains
  const t0 = tday(lump.from)
  const t1 = tday(lump.to)
  const weights = new Array<number>(t1 - t0 + 1).fill(0)
  for (let i = 1; i < followers.length; i++) {
    const from = tday(followers[i - 1][0])
    const to = tday(followers[i][0])
    const gain = Math.max(0, followers[i][1] - followers[i - 1][1]) / (to - from)
    for (let d = from + 1; d <= to; d++) if (d >= t0 && d <= t1) weights[d - t0] += gain
  }
  const floor = weights.reduce((a, b) => a + b, 0) / weights.length / 4
  const totalWeight = weights.reduce((a, b) => a + b + floor, 0)
  let share = 0
  const estimated: Point[] = weights.map((w, i) => {
    share += w + floor
    const d = new Date((t0 + i) * 864e5).toISOString().slice(0, 10)
    return { label: day(d), t: t0 + i, value: (lumpViews * share) / totalWeight, tipValue: (lumpViews * (w + floor)) / totalWeight }
  })
  // The line is the running total; hovering shows that day's own views
  const lifetime = estimated.concat(views.map(([d, v]) => ({ label: day(d), t: tday(d), value: (running += v), tipValue: v })))
  // The newest hand-typed totals (data.latest): the lifetime and follower lines end on that day
  const L = data.latest
  if (L && tday(L.date) > lifetime[lifetime.length - 1].t!) {
    lifetime.push({ label: day(L.date), t: tday(L.date), value: L.lifetimeViews, extra: 'lifetime views' })
  }
  const follows: [string, number][] =
    L && tday(L.date) > tday(followers[followers.length - 1][0]) ? [...followers, [L.date, L.followers]] : followers
  // New followers in the last 28 days (Instagram's own figure, Dec 10); the line is the follower count over those days
  const end = tday(follows[follows.length - 1][0])
  const lastMonth = follows.filter(([d]) => tday(d) >= end - 28)
  const months = data.monthly.map((m) => ({ name: MONTHS[Number(m.month.slice(5)) - 1], views: m.views }))
  const monthlyAvg = months.reduce((t, m) => t + m.views, 0) / months.length

  return [
    { label: 'Lifetime views', value: L ? full(L.lifetimeViews) : data.lifetimeLabel || full(running), sub: 'since ' + since, unit: 'daily views', points: lifetime },
    {
      label: 'Total followers',
      value: full(follows[follows.length - 1][1]),
      sub: '',
      unit: 'followers',
      points: follows.map(([d, v]) => ({ label: day(d), t: tday(d), value: v })),
    },
    {
      label: 'New followers',
      value: '+' + full(NEW_FOLLOWERS_28),
      sub: 'last 28 days',
      unit: 'followers',
      points: lastMonth.map(([d, v]) => ({ label: day(d), t: tday(d), value: v })),
    },
    {
      label: 'Monthly average views',
      value: full(monthlyAvg),
      sub: '',
      unit: 'total views',
      points: months.map((m) => ({ label: m.name, value: m.views })),
      markers: true,
      allLabels: true,
    },
  ]
}

/** A tile's number counts up from 0 the first time the section is shown. */
function CountUp({ text, run, delay, instant }: { text: string; run: boolean; delay: number; instant?: boolean }) {
  const m = text.match(/^(\D*)([\d,]+)$/)
  const target = m ? parseInt(m[2].replace(/,/g, ''), 10) : 0
  const animate = !!m && !prefersReducedMotion()
  const [shown, setShown] = useState(animate ? m![1] + '0' : text)
  useEffect(() => {
    if (!animate || !run) return
    const DURATION = 1600
    let timer = 0
    const wait = window.setTimeout(() => {
      const start = Date.now()
      // plain timers, so the real value always lands even in a background tab
      timer = window.setInterval(() => {
        const t = Math.min(1, (Date.now() - start) / DURATION)
        setShown(t < 1 ? m![1] + full(target * (1 - Math.pow(1 - t, 3))) : text)
        if (t >= 1) window.clearInterval(timer)
      }, 30)
    }, delay)
    return () => {
      window.clearTimeout(wait)
      window.clearInterval(timer)
    }
    // Runs once, when the section is first shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run])
  return <>{instant ? text : shown}</>
}

/** `printing`: the PDF export is being made, so the numbers show their final values */
export default function AccountAnalytics({ shown, printing = false }: { shown: boolean; printing?: boolean }) {
  const [metrics, setMetrics] = useState<Metric[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [current, setCurrent] = useState(0)
  // Once shown, the tiles have counted up and stay put
  const [seen, setSeen] = useState(shown)
  if (shown && !seen) setSeen(true)
  const svg = useRef<SVGSVGElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const revealed = useRef(new Set<number>()) // graphs that have already played their draw-in

  useEffect(() => {
    fetch(DATA_URL, { cache: 'no-cache' })
      .then((r) => r.json())
      .then((d: Data) => setMetrics(build(d)))
      .catch(() => setFailed(true))
  }, [])

  useLayoutEffect(() => {
    const node = svg.current
    const tipNode = tip.current
    if (!metrics || !node || !tipNode) return
    const draw = () => {
      const m = metrics[current]
      const pts = m.points
      const W = Math.max(280, node.clientWidth || (node.parentNode as HTMLElement).clientWidth)
      const H = Math.round(Math.min(460, Math.max(window.innerWidth <= 900 ? 200 : 150, W * 0.42)))
      const pad = { l: 58, r: 18, t: 14, b: 34 }
      const iw = W - pad.l - pad.r
      const ih = H - pad.t - pad.b
      const top = niceMax(Math.max(...pts.map((p) => p.value)))
      // Dated series sit at their true date; the monthly series is evenly spaced
      const pos = pts.map((p, i) => (p.t === undefined ? i : p.t))
      const span = pos[pos.length - 1] - pos[0] || 1
      const x = (i: number) => pad.l + ((pos[i] - pos[0]) / span) * iw
      const y = (v: number) => pad.t + ih - (v / top) * ih
      const nearest = (target: number) => {
        let best = 0
        for (let i = 1; i < pos.length; i++) if (Math.abs(pos[i] - target) < Math.abs(pos[best] - target)) best = i
        return best
      }
      const el = (name: string, attrs: Record<string, string | number>) => {
        const n = document.createElementNS(NS, name)
        for (const k in attrs) n.setAttribute(k, String(attrs[k]))
        node.appendChild(n)
        return n
      }

      node.innerHTML = ''
      node.setAttribute('viewBox', `0 0 ${W} ${H}`)
      node.setAttribute('aria-label', m.label + ': ' + m.value + (m.sub ? ', ' + m.sub : ''))
      tipNode.hidden = true
      for (const v of [0, top / 2, top]) {
        el('line', { class: 'grid', x1: pad.l, x2: W - pad.r, y1: y(v), y2: y(v) })
        el('text', { class: 'axis-text', x: pad.l - 12, y: y(v) + 5, 'text-anchor': 'end' }).textContent = short(v)
      }
      const labelAt = m.allLabels ? pts.map((_, i) => i) : [0, nearest(pos[0] + span / 2), pts.length - 1]
      labelAt.forEach((i, n) => {
        const anchor = n === 0 ? 'start' : n === labelAt.length - 1 ? 'end' : 'middle'
        el('text', { class: 'axis-text', x: x(i), y: H - 8, 'text-anchor': anchor }).textContent = pts[i].label
      })
      const d = pts.map((p, k) => (k ? 'L' : 'M') + x(k).toFixed(1) + ' ' + y(p.value).toFixed(1)).join(' ')
      const line = el('path', { class: 'line', d }) as SVGPathElement
      const dots = m.markers ? pts.map((p, i) => el('circle', { class: 'dot', cx: x(i), cy: y(p.value), r: 5 }) as SVGCircleElement) : []

      // The first time a graph is shown (and its section is on screen), its line draws in from left to right
      if (shown && !revealed.current.has(current)) {
        revealed.current.add(current)
        if (!prefersReducedMotion()) {
          const length = line.getTotalLength()
          const duration = 1600
          line.style.strokeDasharray = String(length)
          line.style.strokeDashoffset = String(length)
          dots.forEach((dot) => (dot.style.opacity = '0'))
          line.getBoundingClientRect() // apply the start state before animating
          line.style.transition = `stroke-dashoffset ${duration}ms ease-in-out`
          line.style.strokeDashoffset = '0'
          dots.forEach((dot, i) => {
            dot.style.transition = `opacity 250ms ease ${Math.round((i / Math.max(1, dots.length - 1)) * duration)}ms`
            dot.style.opacity = '1'
          })
          window.setTimeout(() => {
            line.style.transition = ''
            line.style.strokeDasharray = ''
            line.style.strokeDashoffset = ''
          }, duration + 100)
        }
      }

      const cross = el('line', { class: 'cross', y1: pad.t, y2: pad.t + ih, visibility: 'hidden' })
      const hoverDot = el('circle', { class: 'dot', r: 6, visibility: 'hidden' })
      const move = (ev: PointerEvent) => {
        const box = node.getBoundingClientRect()
        const px = ((ev.clientX - box.left) / box.width) * W
        const i = nearest(pos[0] + ((px - pad.l) / iw) * span)
        const p = pts[i]
        cross.setAttribute('x1', String(x(i)))
        cross.setAttribute('x2', String(x(i)))
        hoverDot.setAttribute('cx', String(x(i)))
        hoverDot.setAttribute('cy', String(y(p.value)))
        cross.setAttribute('visibility', 'visible')
        hoverDot.setAttribute('visibility', 'visible')
        tipNode.innerHTML = '<b></b><span></span>'
        tipNode.firstChild!.textContent = full(p.tipValue === undefined ? p.value : p.tipValue)
        tipNode.lastChild!.textContent = p.label + ' · ' + (p.extra || m.unit)
        tipNode.hidden = false
        const width = node.clientWidth
        const left = x(i) * (width / W)
        const flip = left > width / 2
        tipNode.style.left = flip ? '' : left + 12 + 'px'
        tipNode.style.right = flip ? width - left + 12 + 'px' : ''
      }
      const leave = () => {
        cross.setAttribute('visibility', 'hidden')
        hoverDot.setAttribute('visibility', 'hidden')
        tipNode.hidden = true
      }
      node.onpointermove = move
      node.onpointerdown = move
      node.onpointerleave = leave
    }
    draw()
    let timer = 0
    const onResize = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(draw, 120)
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', onResize)
    }
  }, [metrics, current, shown])

  if (failed) return <p className="font-sans text-[15px] text-[#555]">Stats unavailable right now</p>

  return (
    <div className="analytics">
      <div className="analytics-tiles" role="tablist" aria-label="Choose a stat">
        {(metrics ?? []).map((m, i) => (
          <button
            key={m.label}
            type="button"
            role="tab"
            aria-selected={i === current}
            className="analytics-tile"
            onClick={() => setCurrent(i)}
          >
            <span className="analytics-tile-label">{m.label}</span>
            <span className="analytics-tile-value">
              <CountUp text={m.value} run={seen} delay={i * 120} instant={printing} />
            </span>
            <span className="analytics-tile-sub">{m.sub || ' '}</span>
          </button>
        ))}
      </div>
      <div className="analytics-chart" role="tabpanel">
        <svg ref={svg} role="img" />
        <div ref={tip} className="analytics-tip" hidden />
      </div>
    </div>
  )
}
