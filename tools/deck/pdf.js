// Part of the brands deck build (JXA, macOS): run by build.mjs
ObjC.import('AppKit')
ObjC.import('PDFKit')
function run(argv) {
  const [out, ...files] = argv
  const pdf = $.PDFDocument.alloc.init
  files.forEach((f, n) => {
    const image = $.NSImage.alloc.initWithSize($.NSMakeSize(1280, 720)) // 16:9 landscape pages
    image.addRepresentation($.NSBitmapImageRep.imageRepWithContentsOfFile(f))
    pdf.insertPageAtIndex($.PDFPage.alloc.initWithImage(image), n)
  })
  pdf.writeToFile(out)
  return `${pdf.pageCount} pages`
}
