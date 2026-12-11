/**
 * Builds the brands PDF in the browser, one landscape Letter page per part of the page marked
 * data-pdf-page (Account Analytics, Brand Rates, View Bonus Estimate), each shrunk to fit its page.
 * Made here rather than printed, because Safari ignores the print stylesheet's page orientation.
 * The two libraries load only when someone exports.
 */
const BACKGROUND = '#eceef0'
const MARGIN = 24 // points around each page
const PAD = 40 // pixels of background around a part that is not a whole section

export async function exportPdf(parts: HTMLElement[], filename: string) {
  const [{ toPng }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')])
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter' })
  const pageW = pdf.internal.pageSize.getWidth()
  const pageH = pdf.internal.pageSize.getHeight()

  for (const [i, part] of parts.entries()) {
    // a whole section is a hidden, fixed screen on the page: drawn here as a plain, visible block
    const whole = part.tagName === 'SECTION'
    const pad = whole ? 0 : PAD
    const width = part.clientWidth + pad * 2
    const height = (whole ? part.clientHeight : part.scrollHeight) + pad * 2
    const png = await toPng(part, {
      width,
      height,
      pixelRatio: 2,
      backgroundColor: BACKGROUND,
      style: {
        position: 'relative',
        inset: 'auto',
        top: '0',
        left: '0',
        margin: '0',
        padding: whole ? '' : `${pad}px`,
        boxSizing: 'border-box',
        width: `${width}px`,
        height: `${height}px`,
        opacity: '1',
        translate: 'none',
        transform: 'none',
        transition: 'none',
        overflow: 'visible',
      },
      // screen-only controls stay out of the file
      filter: (node) => !(node instanceof HTMLElement && node.matches('.aud-tabs, .rates-reach')),
    })

    // as large as fits inside the margins, centred
    const s = Math.min((pageW - MARGIN * 2) / width, (pageH - MARGIN * 2) / height)
    if (i > 0) pdf.addPage()
    pdf.setFillColor(BACKGROUND)
    pdf.rect(0, 0, pageW, pageH, 'F')
    pdf.addImage(png, 'PNG', (pageW - width * s) / 2, (pageH - height * s) / 2, width * s, height * s)
  }
  pdf.save(filename)
}
