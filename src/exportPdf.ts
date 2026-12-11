import { LIGHT } from './components/Backdrop'

/**
 * Builds the brands PDF in the browser, each page a screenshot of one screen of the page: the same
 * size and shape as the visitor's window, with the same backdrop. A section that scrolls inside
 * itself (Brand Rates) gives two pages: scrolled to the top, and scrolled to the bottom (the View
 * Bonus Estimate). Made here rather than printed, so every browser gets the same file. The two
 * libraries load only when someone exports.
 */
const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })

export async function exportPdf(screens: HTMLElement[], filename: string) {
  const [{ toPng }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')])
  const W = window.innerWidth
  const H = window.innerHeight
  const ratio = 2
  // pages the shape of the window (1px = 0.75pt)
  const pdf = new jsPDF({ orientation: W >= H ? 'landscape' : 'portrait', unit: 'pt', format: [W * 0.75, H * 0.75] })
  const pageW = pdf.internal.pageSize.getWidth()
  const pageH = pdf.internal.pageSize.getHeight()
  let first = true
  const addPage = (src: string) => {
    if (!first) pdf.addPage([pageW, pageH], W >= H ? 'landscape' : 'portrait')
    first = false
    pdf.addImage(src, 'PNG', 0, 0, pageW, pageH)
  }

  for (const screen of screens) {
    // the whole section, drawn as a plain visible block on the page's backdrop
    const height = Math.max(H, screen.scrollHeight)
    const png = await toPng(screen, {
      width: W,
      height,
      pixelRatio: ratio,
      style: {
        position: 'relative',
        inset: 'auto',
        top: '0',
        left: '0',
        width: `${W}px`,
        height: `${height}px`,
        opacity: '1',
        translate: 'none',
        transform: 'none',
        transition: 'none',
        overflow: 'visible',
        background: `${LIGHT} 0 0 / ${W}px ${H}px repeat-y`,
      },
    })
    if (height <= H) {
      addPage(png)
      continue
    }
    // scrolls inside itself: one window at the top, one at the bottom
    const img = await load(png)
    for (const y of [0, img.height - H * ratio]) {
      const canvas = document.createElement('canvas')
      canvas.width = W * ratio
      canvas.height = H * ratio
      canvas.getContext('2d')!.drawImage(img, 0, y, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height)
      addPage(canvas.toDataURL('image/png'))
    }
  }
  pdf.save(filename)
}
