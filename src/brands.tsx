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

/**
 * Deck mode (/brands/?deck=1): the hidden copy the PDF export paints from. Every section laid out at
 * once, final numbers, no animation; the visitor's tier and views come in the address.
 */
const params = new URLSearchParams(window.location.search)
const DECK = params.has('deck')
if (DECK) document.documentElement.classList.add('is-deck')
const TIER_IDS = ['partnership', 'trial', 'ab', 'ugc'] as const
const startTier = (TIER_IDS as readonly string[]).includes(params.get('tier') ?? '') ? (params.get('tier') as Tier['id']) : 'partnership'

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
/** Safari, on a Mac or iOS (not Chrome, Firefox, Edge or Opera, which also say "Safari") */
const isSafari = () => /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg\/|OPR|OPT\//.test(navigator.userAgent)
/** iPhone or iPad (iPadOS reports itself as a Mac, but with a touch screen) */
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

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
  const firstExport = useRef<HTMLAnchorElement>(null)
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
  const [tier, setTier] = useState<Tier['id']>(startTier)

  /*
   * Export PDF: the deck is drawn in the browser from the live page (src/deck/), with the tier and
   * views chosen in the estimate, and downloaded. The link's own file, the last prepared deck, is
   * the fallback if that fails.
   */
  const PDF = '/brands/queniferlung-brand-partnerships.pdf'
  const [exporting, setExporting] = useState(false)
  const [chromeNote, setChromeNote] = useState(false)
  const exportPdf = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (exporting) return
    /*
     * Safari: the export is only tested in Chrome, so send the visitor there instead. iPhone and
     * iPad can open Chrome from a link (googlechromes://); a Mac can't, so copy the page's link and
     * say to open it in Chrome. The same happens on iOS if Chrome isn't installed.
     */
    if (isSafari()) {
      const askForChrome = () => {
        navigator.clipboard?.writeText(window.location.href).catch(() => {})
        setChromeNote(true)
        window.setTimeout(() => setChromeNote(false), 4000)
      }
      if (isIOS()) {
        window.location.href = window.location.href.replace(/^https?:/, 'googlechromes:')
        window.setTimeout(() => !document.hidden && askForChrome(), 1500)
      } else askForChrome()
      return
    }
    setExporting(true)
    try {
      const views = document.querySelector<HTMLInputElement>('#est-views')?.value ?? ''
      const { exportDeck } = await import('./deck/exportDeck')
      const blob = await exportDeck({ tier, views })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'queniferlung-brand-partnerships.pdf'
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 30000)
    } catch (err) {
      console.error('PDF export failed; downloading the prepared deck instead', err)
      window.location.href = PDF
    } finally {
      setExporting(false)
    }
  }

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
    if (DECK || at !== 1 || narrow || introPlayed.current || !left || !right) return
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
      <main>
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
              <a ref={firstExport} className="export-inline" href={PDF} download onClick={exportPdf} aria-busy={exporting}>
                {chromeNote ? 'Link copied – open in Chrome' : exporting ? 'Exporting…' : 'Export PDF'}
              </a>
            </div>
          </div>
          {!DECK && <ReelCarousel />}
        </section>

        {/* 2. Account analytics: the Instagram stats and graph on the left, audience insights on the right */}
        <section className={section(at === 1)} aria-hidden={at !== 1} inert={at !== 1}>
          <div ref={analytics} className="relative z-10 min-w-0">
            <h2 className="relative -top-[32px] mb-[28px] w-fit font-serif max-[900px]:top-0 text-[clamp(2.4rem,4.2vw,4.5rem)] leading-none font-normal tracking-[-0.015em] text-black max-[900px]:mb-[18px] max-[900px]:text-center">
              Account Analytics
            </h2>
            <AccountAnalytics shown={DECK || at === 1} printing={DECK} />
          </div>
          {!narrow && (
            <div ref={audience} className="flex min-w-0 justify-end">
              <Audience />
            </div>
          )}
        </section>

        {/* Phones only: the audience insights get their own section */}
        {narrow && (
          <section className={section(at === 2)} aria-hidden={at !== 2} inert={at !== 2}>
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
            <div>
              <div className="mb-[28px] flex items-end justify-between gap-4 max-[900px]:mb-[20px]">
                <h2 className="font-serif text-[clamp(2.4rem,4.2vw,4.5rem)] leading-none font-normal tracking-[-0.015em] text-black">
                  Brand Rates
                </h2>
              </div>
              <BrandRates selected={tier} onSelect={setTier} />
            </div>
            <div className="deck-estimate mt-[64px] max-[900px]:mt-[40px]">
              <ReelEstimate selected={tier} onSelect={setTier} initialViews={DECK ? (params.get('views') ?? undefined) : undefined} />
              <p className="rates-contact">
                For any questions, reach out <a href="mailto:queniferlung@gmail.com">queniferlung@gmail.com</a>
              </p>
            </div>
          </div>
        </section>
      </main>
      {/* A small marker at the right edge shows which section you are on */}
      {/* Export to PDF, top right, from section 2 onwards */}
      <a
        className={`export-btn ${at >= 1 ? 'is-on' : ''}`}
        href={PDF}
        download
        onClick={exportPdf}
        aria-busy={exporting}
        tabIndex={at >= 1 ? 0 : -1}
        aria-hidden={at < 1}
      >
        {chromeNote ? 'Link copied – open in Chrome' : exporting ? 'Exporting…' : 'Export PDF'}
      </a>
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
