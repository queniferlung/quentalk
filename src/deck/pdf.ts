/**
 * A minimal PDF writer: one full-page JPEG per page. Enough for the brands deck, with no library.
 * Page size is in points (1/72 inch); 1280 × 720 is 16:9 landscape.
 */
export type PdfPage = { jpeg: Uint8Array; width: number; height: number }

export function makePdf(pages: PdfPage[], pageWidth = 1280, pageHeight = 720): Blob {
  const encoder = new TextEncoder()
  const parts: Uint8Array[] = []
  const offsets: number[] = []
  let length = 0
  const push = (data: string | Uint8Array) => {
    const bytes = typeof data === 'string' ? encoder.encode(data) : data
    parts.push(bytes)
    length += bytes.length
  }
  const object = (id: number, ...body: (string | Uint8Array)[]) => {
    offsets[id] = length
    push(`${id} 0 obj\n`)
    body.forEach(push)
    push('\nendobj\n')
  }

  push('%PDF-1.4\n%âãÏÓ\n') // the second line marks the file as binary
  // objects: 1 catalog, 2 page list, then for each page: the page, its drawing, its image
  const pageId = (i: number) => 3 + i * 3
  object(1, '<< /Type /Catalog /Pages 2 0 R >>')
  object(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${pageId(i)} 0 R`).join(' ')}] /Count ${pages.length} >>`)
  pages.forEach((page, i) => {
    const id = pageId(i)
    object(
      id,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] ` +
        `/Resources << /XObject << /Im0 ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`,
    )
    const draw = `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Im0 Do Q`
    object(id + 1, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`)
    object(
      id + 2,
      `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB ` +
        `/BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`,
      page.jpeg,
      '\nendstream',
    )
  })

  const xref = length
  const count = pageId(pages.length)
  let table = `xref\n0 ${count}\n0000000000 65535 f \n`
  for (let id = 1; id < count; id++) table += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`
  push(`${table}trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
  return new Blob(parts as BlobPart[], { type: 'application/pdf' })
}
