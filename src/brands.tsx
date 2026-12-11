import { StrictMode, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import AccountAnalytics from './components/AccountAnalytics'
import Audience from './components/Audience'
import Backdrop from './components/Backdrop'
import BrandRates, { type Tier } from './components/BrandRates'
import ReelCarousel from './components/ReelCarousel'
import ReelEstimate from './components/ReelEstimate'
import { prefersReducedMotion } from './motion'
import { useSectionSwap } from './useSectionSwap'

/** Phones and narrow tablets: the audience insights get a section of their own, below the analytics */
const narrowQuery = window.matchMedia('(max-width: 900px)')
const useNarrow = () =>
  useSyncExternalStore(
    (cb) => {
      narrowQuery.addEventListener('change', cb)
      return () => narrowQuery.removeEventListener('change', cb)
    },
    () => narrowQuery.matches,
  )

/** Classes for one full-screen section: only the current one is visible and clickable. */
const section = (on: boolean) =>
  `swap-section grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] items-center gap-8 px-[6vw] max-[900px]:grid-cols-1 max-[900px]:content-center max-[900px]:gap-10 max-[900px]:py-16 ${
    on ? 'is-on' : ''
  }`

/** quenifer.com/brands: one section at a time; a small scroll, swipe or arrow key moves between them. */
function Brands() {
  const narrow = useNarrow()
  const SECTIONS = narrow ? 4 : 3
  const at = Math.min(useSectionSwap(SECTIONS), SECTIONS - 1)

  /*
   * Side by side layout: the first section's Export PDF sits level with the bottom of the front reel's
   * title ("The duality of human nature"), measured once the carousel has laid out, and again on resize.
   */
  const firstExport = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const button = firstExport.current
    if (!button) return
    const place = () => {
      button.style.position = ''
      button.style.top = ''
      if (narrow) return
      const title = document.querySelector('.reel-carousel > li .reel-title')
      const box = button.offsetParent
      if (!title || !box) return
      const bottom = title.getBoundingClientRect().bottom - box.getBoundingClientRect().top
      button.style.position = 'absolute'
      button.style.top = `${bottom - button.offsetHeight}px`
    }
    place()
    const timer = window.setTimeout(place, 300)
    document.fonts?.ready.then(place)
    window.addEventListener('resize', place)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', place)
    }
  }, [narrow])

  // The rate card chosen in Brand Rates; the Reel estimate below follows it
  const [tier, setTier] = useState<Tier['id']>('partnership')

  // Export: lay out section 2 onwards for the file (every tab, final numbers), build a landscape PDF
  // of them and download it, then put the page back. If that fails, the print dialog opens instead.
  const [printing, setPrinting] = useState(false)
  useEffect(() => {
    if (!printing) return
    let cancelled = false
    const run = async () => {
      await document.fonts?.ready
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))) // the export layout has rendered
      const pages = [...document.querySelectorAll<HTMLElement>('main [data-pdf-page]')]
      try {
        const { exportPdf } = await import('./exportPdf')
        await exportPdf(pages, 'queniferlung-brand-rates.pdf')
      } catch (err) {
        console.error('PDF export failed, opening the print dialog instead', err)
        if (!cancelled) window.print()
      }
      if (!cancelled) setPrinting(false)
    }
    run()
    return () => {
      cancelled = true
    }
  }, [printing])

  /*
   * The first time section 2 opens (side by side layout only): the analytics fade in at the middle
   * of the screen, slide left into place, then the audience insights fade in on the right.
   */
  const analytics = useRef<HTMLDivElement>(null)
  const audience = useRef<HTMLDivElement>(null)
  const introPlayed = useRef(false)
  useLayoutEffect(() => {
    const left = analytics.current
    const right = audience.current
    if (at !== 1 || narrow || introPlayed.current || !left || !right) return
    introPlayed.current = true
    if (prefersReducedMotion()) return
    const box = left.getBoundingClientRect()
    const toMiddle = `translateX(${(window.innerWidth / 2 - (box.left + box.width / 2)).toFixed(1)}px)`
    const START = 350 // the section itself starts fading in after 0.35s
    const SOFT = 'cubic-bezier(0.45, 0, 0.15, 1)' // a slow start and a long, soft landing
    left.animate(
      [
        { opacity: 0, transform: toMiddle, easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)' },
        { opacity: 1, transform: toMiddle, offset: 0.3 },
        { opacity: 1, transform: toMiddle, offset: 0.45, easing: SOFT },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 3200, delay: START, fill: 'backwards' },
    )
    // the heading is centred over the tiles and graph while in the middle, then moves to the left edge with them
    const heading = left.querySelector('h2')
    if (heading) {
      const centre = `translateX(${((box.width - heading.getBoundingClientRect().width) / 2).toFixed(1)}px)`
      heading.animate(
        [
          { transform: centre },
          { transform: centre, offset: 0.45, easing: SOFT },
          { transform: 'none' },
        ],
        { duration: 3200, delay: START, fill: 'backwards' },
      )
    }
    right.animate(
      [
        { opacity: 0, transform: 'translateY(10px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 1300, delay: START + 2700, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' },
    )
  }, [at, narrow])
  return (
    <>
      <Backdrop />
      <main className={printing ? 'is-printing' : ''}>
        {/* 1. Heading on the left, the QuenTalk reels carousel on the right */}
        <section className={section(at === 0)} aria-hidden={at !== 0} inert={at !== 0}>
          {/* Heading and byline sit a little above the carousel's middle */}
          <div className="relative -top-[40px] max-[900px]:top-0 max-[900px]:text-center">
            <h1 className="font-serif text-[clamp(3rem,6.2vw,6.5rem)] leading-[1.02] font-normal tracking-[-0.015em] text-black max-[900px]:text-center">
              Brand Partnerships
              <br />
              &amp; UGC
            </h1>
            <a
              href="https://www.instagram.com/queniferlung/"
              target="_blank"
              rel="noopener"
              className="mt-[30px] inline-block font-sans text-[17px] leading-none text-[#555] underline-offset-4 hover:text-black hover:underline"
            >
              By @queniferlung
            </a>
            {/* the same export as the corner button on the later sections */}
            <div className="mt-[22px]">
              <button ref={firstExport} type="button" className="export-inline" onClick={() => setPrinting(true)} disabled={printing}>
                {printing ? 'Exporting…' : 'Export PDF'}
              </button>
            </div>
          </div>
          <ReelCarousel />
        </section>

        {/* 2. Account analytics: the Instagram stats and graph on the left, audience insights on the right */}
        <section data-pdf-page className={section(at === 1)} aria-hidden={at !== 1} inert={at !== 1}>
          <div ref={analytics} className="relative z-10 min-w-0">
            <h2 className="relative -top-[32px] mb-[28px] w-fit font-serif max-[900px]:top-0 text-[clamp(2.4rem,4.2vw,4.5rem)] leading-none font-normal tracking-[-0.015em] text-black max-[900px]:mb-[18px] max-[900px]:text-center">
              Account Analytics
            </h2>
            <AccountAnalytics shown={at === 1} printing={printing} />
          </div>
          {!narrow && (
            <div ref={audience} className="flex min-w-0 justify-end">
              <Audience printAll={printing} />
            </div>
          )}
        </section>

        {/* Phones only: the audience insights get their own section */}
        {narrow && (
          <section data-pdf-page className={section(at === 2)} aria-hidden={at !== 2} inert={at !== 2}>
            <Audience />
          </section>
        )}

        {/*
          Brand rates, with how the view bonus works and the Reel estimate below them. Taller than the
          screen, so this section scrolls inside itself (useSectionSwap leaves its scrolling alone).
        */}
        <section
          className={`${section(at === SECTIONS - 1)} is-scroll`}
          aria-hidden={at !== SECTIONS - 1}
          inert={at !== SECTIONS - 1}
        >
          <div className="col-span-full mx-auto w-full max-w-[1180px] min-w-0">
            {/* the PDF gives the rates and the estimate a page each (data-pdf-page) */}
            <div data-pdf-page>
              <div className="mb-[28px] flex items-end justify-between gap-4 max-[900px]:mb-[20px]">
                <h2 className="font-serif text-[clamp(2.4rem,4.2vw,4.5rem)] leading-none font-normal tracking-[-0.015em] text-black">
                  Brand Rates
                </h2>
              </div>
              <BrandRates selected={tier} onSelect={setTier} />
            </div>
            <div data-pdf-page className="mt-[64px] max-[900px]:mt-[40px]">
              <ReelEstimate selected={tier} onSelect={setTier} />
              <p className="rates-contact">
                For any questions, reach out <a href="mailto:queniferlung@gmail.com">queniferlung@gmail.com</a>
              </p>
            </div>
          </div>
        </section>
      </main>
      {/* A small marker at the right edge shows which section you are on */}
      {/* Export to PDF, top right, from section 2 onwards */}
      <button
        type="button"
        className={`export-btn ${at >= 1 ? 'is-on' : ''}`}
        onClick={() => setPrinting(true)}
        disabled={printing}
        tabIndex={at >= 1 ? 0 : -1}
        aria-hidden={at < 1}
      >
        {printing ? 'Exporting…' : 'Export PDF'}
      </button>
      <div aria-hidden className="swap-dot">
        <span style={{ transform: `translateY(${(at / (SECTIONS - 1)) * 62}px)` }} />
      </div>
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Brands />
  </StrictMode>,
)
