import { backdrop, Painter, type Region } from './paint'
import { makePdf, type PdfPage } from './pdf'

/**
 * Builds the brands deck PDF in the visitor's browser, laid out like the approved screenshots:
 *   1. section 1            a fixed picture (public/brands/deck-cover.jpg; the carousel rarely changes)
 *   2. Account Analytics    the section as on screen (Location tab)
 *   3. Audience + Followers' active times, side by side
 *   4. Brand Rates          the cards
 *   5. View Bonus Estimate  with the contact line, centred
 * Pages 2–5 are painted from a hidden copy of the page at a desktop size (so phones get the same
 * layout), in deck mode: final numbers, no animation, the visitor's chosen tier and views.
 */
const W = 1325, H = 745 // the desktop window the deck is laid out at (CSS pixels)
const OUT_W = 2560, OUT_H = 1440 // each page's picture
const K = OUT_W / W // canvas pixels per CSS pixel on full-screen pages

const nextFrame = (win: Window) => new Promise((r) => win.requestAnimationFrame(() => win.requestAnimationFrame(r)))

async function waitFor(test: () => boolean, ms = 15000) {
  const end = Date.now() + ms
  while (!test()) {
    if (Date.now() > end) throw new Error('deck page did not finish loading')
    await new Promise((r) => setTimeout(r, 100))
  }
}

/** a box around elements, grown by `pad`, as a region of the frame */
function around(els: Element[], pad: number): Region {
  const rects = els.map((e) => e.getBoundingClientRect())
  const x = Math.min(...rects.map((r) => r.left)) - pad
  const y = Math.min(...rects.map((r) => r.top)) - pad
  return { x, y, width: Math.max(...rects.map((r) => r.right)) + pad - x, height: Math.max(...rects.map((r) => r.bottom)) + pad - y }
}

const jpeg = (canvas: HTMLCanvasElement) =>
  new Promise<Uint8Array>((resolve, reject) =>
    canvas.toBlob((b) => (b ? b.arrayBuffer().then((a) => resolve(new Uint8Array(a)), reject) : reject(new Error('no image'))), 'image/jpeg', 0.9),
  )

export async function exportDeck({ tier, views }: { tier: string; views: string }): Promise<Blob> {
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.tabIndex = -1
  Object.assign(frame.style, { position: 'fixed', left: '-20000px', top: '0', width: `${W}px`, height: `${H}px`, border: '0', opacity: '0', pointerEvents: 'none' })
  frame.src = `/brands/?deck=1&tier=${encodeURIComponent(tier)}&views=${encodeURIComponent(views)}`
  const loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }))
  document.body.append(frame)
  try {
    await loaded
    const win = frame.contentWindow!
    const doc = frame.contentDocument!
    const sections = () => Array.from(doc.querySelectorAll('main > section'))
    // the analytics graph is drawn once its data arrives
    await waitFor(() => !!sections()[1]?.querySelector('.analytics-chart svg path') && !!doc.querySelector('.bonus'))
    await doc.fonts.ready
    await nextFrame(win)

    // the canvas lives in the frame's document, so it draws with the fonts loaded there
    const canvas = doc.createElement('canvas')
    canvas.width = OUT_W
    canvas.height = OUT_H
    const ctx = canvas.getContext('2d')!
    const pages: PdfPage[] = []
    const add = async () => pages.push({ jpeg: await jpeg(canvas), width: OUT_W, height: OUT_H })
    const fresh = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      backdrop(ctx, OUT_W, OUT_H)
    }
    const screen: Region = { x: 0, y: 0, width: W, height: H }

    // 1. the cover
    const cover = new Uint8Array(await (await fetch('/brands/deck-cover.jpg')).arrayBuffer())
    pages.push({ jpeg: cover, width: OUT_W, height: OUT_H })

    // 2. Account Analytics
    const [, analytics, rates] = sections()
    fresh()
    let p = new Painter(ctx, win, screen, { x: 0, y: 0, scale: K })
    await p.paint(analytics)
    p.done()
    await add()

    // 3. the Audience and Followers' active times tabs, side by side; the "Last 28 days" row left out
    const aud = analytics.querySelector('.aud')!
    const tab = async (label: string) => {
      Array.from(aud.querySelectorAll<HTMLButtonElement>('[role=tab]')).find((b) => b.textContent?.includes(label))?.click()
      await nextFrame(win)
    }
    const noKpis = (el: Element) => el.matches('.aud-range, .aud-kpis')
    const panelRegion = () => around([aud.querySelector('.aud-tabs')!, aud.querySelector('.aud-panel > *')!], 40)
    await tab('Audience')
    const a = panelRegion()
    // measure the other tab first, to lay the pair out
    await tab('active times')
    const b = panelRegion()
    const side = 200, gap = 170
    const s = (OUT_W - side * 2 - gap) / (a.width + b.width)
    const top = (OUT_H - Math.max(a.height, b.height) * s) / 2
    fresh()
    p = new Painter(ctx, win, b, { x: side + a.width * s + gap, y: top, scale: s }, noKpis)
    await p.paint(aud)
    p.done()
    await tab('Audience')
    p = new Painter(ctx, win, a, { x: side, y: top, scale: s }, noKpis)
    await p.paint(aud)
    p.done()
    await tab('Location')
    await add()

    // 4. Brand Rates: the title and cards (the estimate below them is page 5)
    const estimate = rates.querySelector('.deck-estimate')!
    rates.scrollTop = 0
    fresh()
    p = new Painter(ctx, win, screen, { x: 0, y: 0, scale: K }, (el) => el === estimate)
    await p.paint(rates)
    p.done()
    await add()

    // 5. View Bonus Estimate and the contact line, centred at the same size as on screen
    const e = around([estimate.querySelector('.bonus')!, estimate.querySelector('.rates-contact')!], 40)
    fresh()
    const k = Math.min(K, (OUT_W - 160) / e.width, (OUT_H - 160) / e.height)
    p = new Painter(ctx, win, e, { x: (OUT_W - e.width * k) / 2, y: (OUT_H - e.height * k) / 2, scale: k })
    await p.paint(estimate)
    p.done()
    await add()

    return makePdf(pages)
  } finally {
    frame.remove()
  }
}
