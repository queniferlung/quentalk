/**
 * Builds the brands PDF in the browser: each section becomes an image on landscape Letter pages, so
 * the file is landscape in every browser (Safari ignores the print stylesheet's page orientation).
 * The two libraries load only when someone exports.
 */
const BACKGROUND = '#eceef0'
const MARGIN = 24 // points

/** Loads a data URL into an image, to cut it into page-sized slices */
const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })

export async function exportPdf(sections: HTMLElement[], filename: string) {
  const [{ toPng }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')])
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter' })
  const pageW = pdf.internal.pageSize.getWidth()
  const pageH = pdf.internal.pageSize.getHeight()
  const boxW = pageW - MARGIN * 2
  const boxH = pageH - MARGIN * 2
  let first = true
  const newPage = () => {
    if (!first) pdf.addPage()
    first = false
    pdf.setFillColor(BACKGROUND)
    pdf.rect(0, 0, pageW, pageH, 'F')
  }

  for (const section of sections) {
    const width = section.clientWidth
    const height = section.scrollHeight
    const ratio = 2
    // the section is a hidden, fixed screen on the page: drawn here as a plain, visible block
    const png = await toPng(section, {
      width,
      height,
      pixelRatio: ratio,
      backgroundColor: BACKGROUND,
      style: {
        position: 'relative',
        inset: 'auto',
        top: '0',
        left: '0',
        opacity: '1',
        translate: 'none',
        transform: 'none',
        transition: 'none',
        overflow: 'visible',
        height: `${height}px`,
      },
      // screen-only controls stay out of the file
      filter: (node) => !(node instanceof HTMLElement && node.matches('.aud-tabs, .rates-reach')),
    })

    const scale = boxW / width
    if (height * scale <= boxH) {
      // fits on one page: as large as fits, centred
      const s = Math.min(scale, boxH / height)
      newPage()
      pdf.addImage(png, 'PNG', (pageW - width * s) / 2, (pageH - height * s) / 2, width * s, height * s)
      continue
    }
    // taller than a page (Brand Rates): full width, cut into page-high slices
    const img = await load(png)
    const sliceH = Math.floor((boxH / scale) * ratio) // in image pixels
    for (let y = 0; y < img.height; y += sliceH) {
      const h = Math.min(sliceH, img.height - y)
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = h
      canvas.getContext('2d')!.drawImage(img, 0, y, img.width, h, 0, 0, img.width, h)
      newPage()
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', MARGIN, MARGIN, boxW, (h / ratio) * scale)
    }
  }
  pdf.save(filename)
}
