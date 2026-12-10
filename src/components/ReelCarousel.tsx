import { useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../motion'

/** QuenTalk reels, best first (same list and order as the carousel on qthos.co). */
const REELS = [
  { id: 'Db_t3lbSKX8', views: '1M', title: 'The duality of human nature' },
  { id: 'Deph-2Vyb6g', views: '772K', title: 'The urge to be validated' },
  { id: 'DbuPvdOKW8T', views: '403K', title: 'The pressure to find your purpose' },
  { id: 'Db1epHoSrBf', views: '319K', title: 'Rewrite the narrative of your past' },
  { id: 'DfNpvwEKaD4', views: '287K', title: 'Passion vs Unconditional Love' },
  { id: 'Dez6Rcty5q3', views: '222K', title: 'The emptiness of modern life' },
  { id: 'DfprDcBqF3O', views: '216K', title: 'Vulnerability as a weakness' },
  { id: 'DdpQ4gCSsaC', views: '213K', title: 'Lust, attraction & attachment' },
  { id: 'Dc-6qMzKXJd', views: '128K', title: 'The wisdom of the crowd' },
  { id: 'DfBA_wfKAZk', views: '90K', title: 'Grief' },
  { id: 'Dd61V22qg5N', views: '71K', title: 'Emotional independence in friendships' },
  { id: 'Ddxbf41psbg', views: '71K', title: 'The desire to feel seen & understood' },
  { id: 'DfXcL42Kd7L', views: '58K', title: 'Overcoming imposter syndrome' },
  { id: 'Df6pwFDqUUW', views: '53K', title: 'Kindness in a transactional world' },
  { id: 'Dfpu_cQKwOs', views: '28K', title: 'Where intuition comes from' },
  { id: 'DffdIqmqfuI', views: '26K', title: 'Being alone vs feeling lonely' },
  { id: 'DewGXoiK-qu', views: '22K', title: 'Living in the moment' },
  { id: 'DfIvMrRPYkV', views: '18K', title: 'Prove your point with kindness' },
  { id: 'DfDEphUPGYT', views: '18K', title: 'Finding yourself & self-actualization' },
  { id: 'DgJSFcwMoqb', views: '17K', title: 'Improving your weaknesses' },
]

/** Best in the middle, 2nd on its left, 3rd on its right, then alternating outwards round the ring. */
function ringOrder<T>(ranked: T[]): T[] {
  const n = ranked.length
  const out = new Array<T>(n)
  out[0] = ranked[0]
  for (let r = 1, left = n - 1, right = 1; r < n; r++) {
    if (r % 2) out[left--] = ranked[r]
    else out[right++] = ranked[r]
  }
  return out
}
const RING = ringOrder(REELS)

const ANGLE = 32 // how far the side reels turn away, in degrees
const SIDE = 0.75 // opacity of every reel except the front one

/**
 * Turns the list into a drum: one reel faces front, its neighbours face outwards. It stays still
 * until dragged, swiped or scrolled sideways, then settles on the nearest reel. Ported from qthos.co.
 */
function startCarousel(list: HTMLOListElement) {
  const items = Array.from(list.children) as HTMLLIElement[]
  const N = items.length
  let pos = 0 // which reel is at the centre (fractional while turning)
  let vel = 0 // reels per second
  let target: number | null = null
  let held = false
  let dragged = false
  let onScreen = true
  let startX = 0
  let startPos = 0
  let lastX = 0
  let lastT = 0
  let step1 = 200
  let step2 = 130
  let raf = 0
  let prev = 0

  const measure = () => {
    const w = items[0].offsetWidth || 260
    step1 = w * 1.06
    step2 = w * 0.74
  }
  // Shortest way round from the centre to reel i
  const offset = (i: number) => {
    let d = (i - pos) % N
    if (d > N / 2) d -= N
    if (d < -N / 2) d += N
    return d
  }
  const place = () => {
    for (let i = 0; i < N; i++) {
      const d = offset(i)
      const a = Math.abs(d)
      const s = d < 0 ? -1 : 1
      const near = Math.min(a, 1)
      const far = Math.max(a - 1, 0)
      const st = items[i].style
      if (a >= 3) {
        st.visibility = 'hidden'
        continue
      }
      st.visibility = ''
      st.transform = `translateX(${(s * (near * step1 + far * step2)).toFixed(1)}px) translateZ(${(-near * 170 - far * 120).toFixed(1)}px) rotateY(${(
        s *
        (near + far * 0.56) *
        ANGLE
      ).toFixed(2)}deg) scale(${(1 + (1 - near) * 0.08 - Math.min(far, 1) * 0.16).toFixed(3)})`
      const t = Math.min(a / 0.6, 1)
      st.opacity = (
        (1 - (1 - SIDE) * t * t * (3 - 2 * t) - 0.1 * Math.min(far, 1)) *
        Math.max(0, Math.min(1, (3 - a) / 0.8))
      ).toFixed(3)
      // the outer pair dissolves towards its outer edge (the fade mask is set in the styles; only its position slides)
      const mp = `${(50 + 50 * s * Math.min(far, 1)).toFixed(2)}% 0`
      st.setProperty('-webkit-mask-position', mp)
      st.maskPosition = mp
      st.zIndex = String(1000 - Math.round(a * 100))
      st.pointerEvents = a > 2.75 ? 'none' : ''
    }
  }
  const wake = () => {
    if (!raf) {
      prev = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }
  const glide = (to: number) => {
    target = to
    wake()
  }
  function frame(now: number) {
    raf = 0
    const dt = Math.min(0.05, (now - prev) / 1000 || 0)
    prev = now
    if (!held) {
      if (target !== null) {
        pos += (target - pos) * (1 - Math.exp(-dt * 7))
        vel = 0
        if (Math.abs(target - pos) < 0.002) {
          pos = target
          target = null
        }
      } else {
        // a flick coasts, then settles on the nearest reel
        vel -= vel * (1 - Math.exp(-dt * 2.6))
        pos += vel * dt
        if (Math.abs(vel) < 0.5 && pos !== Math.round(pos)) target = Math.round(pos + vel * 0.15)
      }
    }
    place()
    if (onScreen && !document.hidden && (held || target !== null || Math.abs(vel) > 0.004)) wake()
  }

  const onMove = (e: PointerEvent) => {
    const dx = e.clientX - startX
    if (!dragged && Math.abs(dx) < 6) return
    if (!dragged) {
      dragged = true
      list.classList.add('dragging')
    }
    const now = performance.now()
    const dt = (now - lastT) / 1000
    if (dt > 0.008) {
      vel = vel * 0.4 + (-(e.clientX - lastX) / step1 / dt) * 0.6
      lastX = e.clientX
      lastT = now
    }
    pos = startPos - dx / step1
  }
  const onUp = () => {
    held = false
    list.classList.remove('dragging')
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
    if (performance.now() - lastT > 120) vel = 0 // held still before letting go
    vel = Math.max(-9, Math.min(9, vel))
    wake()
  }
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    held = true
    dragged = false
    target = null
    startX = lastX = e.clientX
    startPos = pos
    lastT = performance.now()
    vel = 0
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    wake()
  }
  // Two-finger sideways scroll on a trackpad (or shift + wheel) turns it too
  let wheelTimer = 0
  const onWheel = (e: WheelEvent) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
    e.preventDefault()
    target = null
    vel = 0
    pos += (e.deltaX / step1) * (e.deltaMode ? 30 : 1)
    window.clearTimeout(wheelTimer)
    wheelTimer = window.setTimeout(() => glide(Math.round(pos)), 140)
    wake()
  }
  const liOf = (e: Event) => (e.target as Element).closest?.('li') as HTMLLIElement | null
  // A click on a side reel turns it to the front; the front reel opens on Instagram
  const onClick = (e: MouseEvent) => {
    const li = liOf(e)
    if (!li) return
    if (dragged) {
      e.preventDefault()
      dragged = false
      return
    }
    const d = offset(items.indexOf(li))
    if (Math.abs(d) > 0.5) {
      e.preventDefault()
      glide(pos + d)
    }
  }
  // Keyboard: tabbing to a reel brings it to the front; arrow keys turn
  const onFocus = (e: FocusEvent) => {
    const li = liOf(e)
    if (li && !held) {
      const d = offset(items.indexOf(li))
      if (Math.abs(d) > 0.5) glide(pos + d)
    }
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    glide((target === null ? Math.round(pos) : target) + (e.key === 'ArrowRight' ? 1 : -1))
  }
  const onDragStart = (e: Event) => e.preventDefault()
  const onVisible = () => !document.hidden && wake()
  let resizeTimer = 0
  const onResize = () => {
    window.clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(() => {
      measure()
      place()
    }, 100)
  }

  list.addEventListener('pointerdown', onDown)
  list.addEventListener('wheel', onWheel, { passive: false })
  list.addEventListener('click', onClick, true)
  list.addEventListener('focusin', onFocus)
  list.addEventListener('keydown', onKey)
  list.addEventListener('dragstart', onDragStart)
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('resize', onResize)
  const io = new IntersectionObserver(
    (entries) => {
      onScreen = entries[0].isIntersecting
      if (onScreen) wake()
    },
    { threshold: 0.05 },
  )
  io.observe(list)

  measure()
  place()
  list.classList.add('in')

  return () => {
    cancelAnimationFrame(raf)
    io.disconnect()
    onUp()
    list.removeEventListener('pointerdown', onDown)
    list.removeEventListener('wheel', onWheel)
    list.removeEventListener('click', onClick, true)
    list.removeEventListener('focusin', onFocus)
    list.removeEventListener('keydown', onKey)
    list.removeEventListener('dragstart', onDragStart)
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('resize', onResize)
  }
}

/** The QuenTalk reels as a turning 3D carousel. */
export default function ReelCarousel({ className = '' }: { className?: string }) {
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => (list.current ? startCarousel(list.current) : undefined), [])
  return (
    <ol
      ref={list}
      aria-label="QuenTalk reels"
      className={`reel-carousel ${prefersReducedMotion() ? 'in' : ''} ${className}`}
    >
      {RING.map((r) => (
        <li key={r.id}>
          <a href={`https://www.instagram.com/reel/${r.id}/`} target="_blank" rel="noopener" draggable={false}>
            <img src={`/reels/${r.id}.jpg`} alt="" width={640} height={1138} draggable={false} />
            <p className="reel-views">{r.views}</p>
            <h3 className="reel-title">{r.title}</h3>
          </a>
        </li>
      ))}
    </ol>
  )
}
