// Composes one page of the brands deck (JXA, macOS): run by build.mjs
ObjC.import('AppKit')
ObjC.import('CoreImage')
function run(argv) {
  const [src, out] = argv
  const W = 2560, H = 1440
  const P3 = $.NSColorSpace.displayP3ColorSpace
  const R = (x, y, w, h) => $.NSMakeRect(x, y, w, h)
  const ctx = () => $.NSGraphicsContext.currentContext
  const canvas = (w, h) => {
    let rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(
      null, w, h, 16, 4, true, false, $.NSCalibratedRGBColorSpace, 0, 0)
    rep = rep.bitmapImageRepByRetaggingWithColorSpace(P3)
    $.NSGraphicsContext.setCurrentContext($.NSGraphicsContext.graphicsContextWithBitmapImageRep(rep))
    ctx().imageInterpolation = $.NSImageInterpolationHigh
    return rep
  }
  const draw = (rep, dst, from, op = $.NSCompositingOperationCopy) => rep.drawInRectFromRectOperationFractionRespectFlippedHints(dst, from, op, 1, false, $())
  const p3 = ([r, g, b]) => $.NSColor.colorWithDisplayP3RedGreenBlueAlpha(r / 255, g / 255, b / 255, 1)
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

  // a panel with its edges faded out: [left, right, top, bottom] fade widths, all plain background
  const feathered = (name, [l, r, t, b]) => {
    const img = $.NSBitmapImageRep.imageRepWithContentsOfFile(`${src}/${name}.png`)
    const w = Number(img.pixelsWide), h = Number(img.pixelsHigh)
    img.setSize($.NSMakeSize(w, h))
    const rep = canvas(w, h)
    draw(img, R(0, 0, w, h), R(0, 0, w, h))
    ctx().compositingOperation = $.NSCompositingOperationDestinationIn
    const fade = (rect, angle) => $.NSGradient.alloc.initWithStartingColorEndingColor($.NSColor.clearColor, $.NSColor.blackColor).drawInRectAngle(rect, angle)
    fade(R(0, 0, l, h), 0)
    fade(R(w - r, 0, r, h), 180)
    fade(R(0, 0, w, b), 90) // AppKit counts y from the bottom
    fade(R(0, h - t, w, t), 270)
    ctx().flushGraphics
    rep.setSize($.NSMakeSize(w, h))
    return { rep, img, w, h }
  }
  const panel = feathered('estimate', [60, 60, 60, 60])

  // layout: centred at its own size (1 screenshot pixel = 1 page pixel), wide space all round
  const s = 1
  const top = Math.round((H - panel.h) / 2)
  panel.x = Math.round((W - panel.w) / 2)
  // the panel's background, read 8px in from its corners, continued across the page
  const inset = 8
  for (const p of [panel]) {
    const at = (x, y) => { const c = p.img.colorAtXY(x, y); return [c.redComponent, c.greenComponent, c.blueComponent].map((v) => v * 255) }
    const avg = (x, y) => { const cs = []; for (let i = -3; i <= 3; i += 3) for (let j = -3; j <= 3; j += 3) cs.push(at(x + i, y + j)); return [0, 1, 2].map((k) => cs.reduce((a, c) => a + c[k], 0) / cs.length) }
    p.c = { TL: avg(inset, inset), TR: avg(p.w - 1 - inset, inset), BL: avg(inset, p.h - 1 - inset), BR: avg(p.w - 1 - inset, p.h - 1 - inset) }
    p.f = (X, Y) => {
      const u = ((X - p.x) / s - inset) / (p.w - 1 - 2 * inset)
      const v = ((Y - top) / s - inset) / (p.h - 1 - 2 * inset)
      return mix(mix(p.c.TL, p.c.TR, u), mix(p.c.BL, p.c.BR, u), v)
    }
  }
  const page = canvas(W, H)
  for (let y = 0; y < H; y++) {
    const Y = H - y - 0.5
    $.NSGradient.alloc.initWithStartingColorEndingColor(p3(panel.f(0, Y)), p3(panel.f(W, Y))).drawInRectAngle(R(0, y, W, 1), 0)
  }
  const put = (p) => draw(p.rep, R(p.x, H - top - p.h * s, p.w * s, p.h * s), R(0, 0, p.w, p.h), $.NSCompositingOperationSourceOver)
  put(panel)
  // fine grey grain over everything, like the site's, so the smooth background shows no steps
  const noise = $.CIFilter.filterWithName('CIRandomGenerator').outputImage
  const desat = $.CIFilter.filterWithName('CIColorControls')
  desat.setValueForKey(noise, 'inputImage')
  desat.setValueForKey($.NSNumber.numberWithDouble(0), 'inputSaturation')
  const grey = desat.outputImage
  grey.drawInRectFromRectOperationFraction(R(0, 0, W, H), R(0, 0, W, H), $.NSCompositingOperationSoftLight, 0.09)
  ctx().flushGraphics
  page.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $()).writeToFileAtomically(`${out}/5-view-bonus-estimate.png`, true)
  return JSON.stringify(panel.c)
}
