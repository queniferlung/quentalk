import { useLayoutEffect, useRef, type ReactNode } from 'react'

/**
 * Shrinks its content, about its middle, when it is taller than the screen: the page never
 * scrolls, so a tall section (on a phone or a short laptop) must fit as it is.
 */
export default function FitToScreen({ className = '', children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const node = box.current
    if (!node) return
    const fit = () => {
      const room = window.innerHeight - 40
      const need = node.offsetHeight
      node.style.scale = need > room && room > 0 ? String(Math.max(0.5, room / need)) : ''
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(node)
    window.addEventListener('resize', fit)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', fit)
    }
  }, [])
  return (
    <div ref={box} className={className}>
      {children}
    </div>
  )
}
