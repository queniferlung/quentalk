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
  // the captures have 40px (80 pixel) of plain background around the content
  const audience = feathered('audience', [70, 70, 60, 60])
  const active = feathered('active-times', [70, 70, 60, 60])

  // layout: side by side, wide margins, tabs lined up at the top, the pair centred
  const side = 200, gap = 170
  const s = (W - side * 2 - gap) / (audience.w + active.w)
  const top = (H - Math.max(audience.h, active.h) * s) / 2 // from the top of the page
  audience.x = side
  active.x = side + audience.w * s + gap
  // each panel's background, read 8px in from its corners, continued across the page as a smooth
  // (bilinear) blend, so the page meets every panel edge in exactly the panel's own colour
  const inset = 8
  for (const p of [audience, active]) {
    const at = (x, y) => { const c = p.img.colorAtXY(x, y); return [c.redComponent, c.greenComponent, c.blueComponent].map((v) => v * 255) }
    const avg = (x, y) => { const cs = []; for (let i = -3; i <= 3; i += 3) for (let j = -3; j <= 3; j += 3) cs.push(at(x + i, y + j)); return [0, 1, 2].map((k) => cs.reduce((a, c) => a + c[k], 0) / cs.length) }
    p.c = { TL: avg(inset, inset), TR: avg(p.w - 1 - inset, inset), BL: avg(inset, p.h - 1 - inset), BR: avg(p.w - 1 - inset, p.h - 1 - inset) }
    // page point (x, y from the top) → colour
    p.f = (X, Y) => {
      const u = ((X - p.x) / s - inset) / (p.w - 1 - 2 * inset)
      const v = ((Y - top) / s - inset) / (p.h - 1 - 2 * inset)
      return mix(mix(p.c.TL, p.c.TR, u), mix(p.c.BL, p.c.BR, u), v)
    }
  }
  const page = canvas(W, H)
  const seamA = audience.x + audience.w * s, seamB = active.x // the gap, where one blend hands over to the other
  for (let y = 0; y < H; y++) {
    const Y = H - y - 0.5
    const row = (x0, c0, x1, c1) => $.NSGradient.alloc.initWithStartingColorEndingColor(p3(c0), p3(c1)).drawInRectAngle(R(x0, y, x1 - x0, 1), 0)
    row(0, audience.f(0, Y), seamA, audience.f(seamA, Y))
    row(seamA, audience.f(seamA, Y), seamB, active.f(seamB, Y))
    row(seamB, active.f(seamB, Y), W, active.f(W, Y))
  }
  const put = (p) => draw(p.rep, R(p.x, H - top - p.h * s, p.w * s, p.h * s), R(0, 0, p.w, p.h), $.NSCompositingOperationSourceOver)
  put(audience)
  put(active)
  // fine grey grain over everything, like the site's, so the smooth background shows no steps
  const noise = $.CIFilter.filterWithName('CIRandomGenerator').outputImage
  const desat = $.CIFilter.filterWithName('CIColorControls')
  desat.setValueForKey(noise, 'inputImage')
  desat.setValueForKey($.NSNumber.numberWithDouble(0), 'inputSaturation')
  const grey = desat.outputImage
  grey.drawInRectFromRectOperationFraction(R(0, 0, W, H), R(0, 0, W, H), $.NSCompositingOperationSoftLight, 0.09)
  ctx().flushGraphics
  page.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $()).writeToFileAtomically(`${out}/3-audience.png`, true)
  return JSON.stringify([audience.c, active.c].map((c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.map(Math.round).join(',')]))))
}
