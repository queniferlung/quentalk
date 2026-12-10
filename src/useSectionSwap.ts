import { useEffect, useRef, useState } from 'react'

/**
 * One section shows at a time: the lightest scroll, swipe or arrow key moves to the next one (and back).
 * The page itself never scrolls. Ported from qthos.co's swap.js.
 */
export function useSectionSwap(count: number) {
  const [index, setIndex] = useState(0)
  const state = useRef(0)

  useEffect(() => {
    const root = document.documentElement
    root.classList.add('section-swap')
    const HOLD = 420 // shortest time between two swaps, so one gesture moves one section
    let lastSwap = 0
    /** A section that scrolls inside itself keeps the gesture while it can still scroll that way */
    const canScroll = (target: EventTarget | null, dir: number) => {
      const box = (target as Element | null)?.closest?.('.swap-section.is-scroll')
      if (!box) return false
      return dir > 0 ? box.scrollTop + box.clientHeight < box.scrollHeight - 2 : box.scrollTop > 2
    }
    const go = (dir: number) => {
      const k = state.current + dir
      if (k < 0 || k >= count) return false
      lastSwap = Date.now()
      state.current = k
      setIndex(k)
      return true
    }

    // Mouse wheel and trackpad. Trackpad momentum events after the fingers lift must not count as a
    // second scroll, but a fresh push (events getting stronger again) does.
    let lastAbs = 0
    let lastWheel = 0
    let armed = true
    let lastSide = 0
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return // pinch-zoom
      const now = Date.now()
      const abs = Math.abs(e.deltaY)
      // Over the reels, a sideways scroll turns the carousel and is never a section change
      if ((e.target as Element).closest?.('.reel-carousel')) {
        if (Math.abs(e.deltaX) * 2 > abs) {
          lastSide = now
          armed = false
          lastAbs = abs
          lastWheel = now
          return
        }
        if (now - lastSide < 900) {
          e.preventDefault()
          lastAbs = abs
          lastWheel = now
          return
        }
      }
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      if (canScroll(e.target, e.deltaY > 0 ? 1 : -1)) {
        lastWheel = now
        lastAbs = abs
        armed = false // reaching the end of the scroll takes a fresh push to change section
        return
      }
      e.preventDefault()
      if (!abs) return
      const quiet = now - lastWheel > 140
      const stronger = abs > lastAbs + 3 && now - lastSwap > HOLD
      if (quiet || stronger) armed = true
      lastAbs = abs
      lastWheel = now
      if (armed && now - lastSwap > HOLD && go(e.deltaY > 0 ? 1 : -1)) armed = false
    }

    // Touch: a few pixels of vertical movement is enough; one swap per touch
    let ty = 0
    let tx = 0
    let used = false
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        used = true
        return
      }
      ty = e.touches[0].clientY
      tx = e.touches[0].clientX
      used = false
    }
    const onTouchMove = (e: TouchEvent) => {
      if (used || e.touches.length !== 1) return
      const dy = e.touches[0].clientY - ty
      const dx = e.touches[0].clientX - tx
      if (Math.abs(dy) < 5 || Math.abs(dy) <= Math.abs(dx)) return
      // on the reels a swipe has to be clearly up or down; a sideways swipe turns them
      if ((e.target as Element).closest?.('.reel-carousel')) {
        if (Math.abs(dx) > 12) {
          used = true
          return
        }
        if (Math.abs(dy) < 28) return
      }
      used = true
      if (canScroll(e.target, dy < 0 ? 1 : -1)) return
      if (Date.now() - lastSwap > HOLD) go(dy < 0 ? 1 : -1)
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      const tag = t?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const k = e.key
      const dir =
        k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)
          ? 1
          : k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey)
            ? -1
            : 0
      if (!dir) return
      if (k === ' ' && (tag === 'BUTTON' || tag === 'A')) return
      const open = document.querySelector('.swap-section.is-on.is-scroll')
      e.preventDefault()
      // in a section that scrolls inside itself, the keys scroll it until its end
      if (open && canScroll(open.firstElementChild, dir)) {
        open.scrollBy({ top: dir * open.clientHeight * 0.6, behavior: 'smooth' })
        return
      }
      go(dir)
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      root.classList.remove('section-swap')
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('keydown', onKey)
    }
  }, [count])

  return index
}
