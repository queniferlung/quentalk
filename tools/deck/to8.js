// Part of the brands deck build (JXA, macOS): run by build.mjs
ObjC.import('AppKit')
function run([f]) {
  const src = $.NSBitmapImageRep.imageRepWithContentsOfFile(f)
  const w = Number(src.pixelsWide), h = Number(src.pixelsHigh)
  let rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(null, w, h, 8, 4, true, false, $.NSCalibratedRGBColorSpace, 0, 0)
  rep = rep.bitmapImageRepByRetaggingWithColorSpace($.NSColorSpace.displayP3ColorSpace)
  $.NSGraphicsContext.setCurrentContext($.NSGraphicsContext.graphicsContextWithBitmapImageRep(rep))
  src.setSize($.NSMakeSize(w, h))
  src.drawInRectFromRectOperationFractionRespectFlippedHints($.NSMakeRect(0, 0, w, h), $.NSMakeRect(0, 0, w, h), $.NSCompositingOperationCopy, 1, false, $())
  $.NSGraphicsContext.currentContext.flushGraphics
  rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $()).writeToFileAtomically(f, true)
  return 'ok'
}
