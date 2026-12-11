/**
 * Paints part of a laid-out page onto a canvas: boxes (backgrounds, borders, rounded corners, shadows,
 * outlines), text (each character where the browser placed it), absolutely placed ::before/::after
 * bars, SVG graphics and form controls. Only what the brands page uses, so the PDF pages follow the
 * real layout, in the real fonts, with the live numbers.
 *
 * Elements come from the deck frame (another document), so types are checked by tag, not instanceof.
 */
export type Region = { x: number; y: number; width: number; height: number } // CSS pixels in the frame
export type Place = { x: number; y: number; scale: number } // canvas pixels; scale = canvas px per CSS px

type Ctx = CanvasRenderingContext2D
type Box = { x: number; y: number; width: number; height: number }

const px = (v: string) => parseFloat(v) || 0

/** Rounded rectangle path; radii clamped to fit */
function roundRect(ctx: Ctx, b: Box, radii: [number, number, number, number]) {
  const max = Math.min(b.width, b.height) / 2
  const [tl, tr, br, bl] = radii.map((r) => Math.max(0, Math.min(r, max)))
  ctx.beginPath()
  ctx.moveTo(b.x + tl, b.y)
  ctx.lineTo(b.x + b.width - tr, b.y)
  ctx.arcTo(b.x + b.width, b.y, b.x + b.width, b.y + tr, tr)
  ctx.lineTo(b.x + b.width, b.y + b.height - br)
  ctx.arcTo(b.x + b.width, b.y + b.height, b.x + b.width - br, b.y + b.height, br)
  ctx.lineTo(b.x + bl, b.y + b.height)
  ctx.arcTo(b.x, b.y + b.height, b.x, b.y + b.height - bl, bl)
  ctx.lineTo(b.x, b.y + tl)
  ctx.arcTo(b.x, b.y, b.x + tl, b.y, tl)
  ctx.closePath()
}

const grow = (b: Box, d: number): Box => ({ x: b.x - d, y: b.y - d, width: b.width + 2 * d, height: b.height + 2 * d })
const transparent = (c: string) => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c)

export class Painter {
  private ctx: Ctx
  private view: Window
  private place: Place
  private skip: (el: Element) => boolean

  constructor(ctx: Ctx, view: Window, region: Region, place: Place, skip: (el: Element) => boolean = () => false) {
    this.ctx = ctx
    this.view = view
    this.place = place
    this.skip = skip
    // draw in the frame's CSS pixels; the transform maps the region onto the canvas
    ctx.save()
    ctx.beginPath()
    ctx.rect(place.x, place.y, region.width * place.scale, region.height * place.scale)
    ctx.clip()
    ctx.setTransform(place.scale, 0, 0, place.scale, place.x - region.x * place.scale, place.y - region.y * place.scale)
  }

  done() {
    this.ctx.restore()
  }

  async paint(el: Element, opacity = 1) {
    const cs = this.view.getComputedStyle(el)
    if (cs.display === 'none' || this.skip(el)) return
    const alpha = opacity * px(cs.opacity || '1')
    const visible = cs.visibility !== 'hidden'
    const tag = el.tagName.toLowerCase()
    const r = el.getBoundingClientRect()
    const box = { x: r.left, y: r.top, width: r.width, height: r.height }

    if (tag === 'svg') {
      if (visible) await this.svg(el as SVGSVGElement, box, alpha)
      return
    }
    if (visible) {
      this.box(box, cs, alpha)
      this.pseudo(el, box, '::before', alpha)
      if (tag === 'select' || tag === 'input') {
        this.control(el as HTMLSelectElement | HTMLInputElement, box, cs, alpha)
        return
      }
      if (tag === 'img') {
        const img = el as HTMLImageElement
        if (img.complete && img.naturalWidth) this.ctx.drawImage(img, box.x, box.y, box.width, box.height)
        return
      }
    }
    for (const node of Array.from(el.childNodes)) {
      if (node.nodeType === 3) {
        if (visible) this.text(node as Text, cs, alpha)
      } else if (node.nodeType === 1) {
        await this.paint(node as Element, alpha)
      }
    }
    if (visible) this.pseudo(el, box, '::after', alpha)
  }

  /** background, shadow, borders and outline of one box */
  private box(b: Box, cs: CSSStyleDeclaration, alpha: number) {
    const ctx = this.ctx
    const radii = (['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'] as const).map((k) => {
      const v = cs[k]
      return v.endsWith('%') ? (px(v) / 100) * Math.min(b.width, b.height) : px(v)
    }) as [number, number, number, number]
    ctx.globalAlpha = alpha

    // the first outer box-shadow: drawn from a shape far off the page, so only its shadow lands here
    const shadow = cs.boxShadow
    if (shadow && shadow !== 'none' && !shadow.includes('inset')) {
      const m = shadow.match(/(rgba?\([^)]*\)|#[0-9a-f]+)\s+(-?[\d.]+)px\s+(-?[\d.]+)px(?:\s+([\d.]+)px)?(?:\s+(-?[\d.]+)px)?/i)
      if (m) {
        const [, color, ox, oy, blur = '0', spread = '0'] = m
        const far = 100000
        const s = this.place.scale
        ctx.save()
        // like CSS, the shadow shows only outside the box (it must not darken a see-through background)
        roundRect(ctx, b, radii)
        ctx.rect(b.x - 10000, b.y - 10000, b.width + 20000, b.height + 20000)
        ctx.clip('evenodd')
        ctx.shadowColor = color
        ctx.shadowBlur = px(blur) * s
        ctx.shadowOffsetX = (px(ox) + far) * s
        ctx.shadowOffsetY = px(oy) * s
        ctx.fillStyle = '#000'
        const shape = grow(b, px(spread))
        roundRect(ctx, { ...shape, x: shape.x - far }, radii.map((r) => r + px(spread)) as typeof radii)
        ctx.fill()
        ctx.restore()
        ctx.globalAlpha = alpha
      }
    }

    if (!transparent(cs.backgroundColor)) {
      ctx.fillStyle = cs.backgroundColor
      roundRect(ctx, b, radii)
      ctx.fill()
    }

    const sides = (['Top', 'Right', 'Bottom', 'Left'] as const).map((s) => ({
      w: cs[`border${s}Style`] === 'none' ? 0 : px(cs[`border${s}Width`]),
      c: cs[`border${s}Color`],
    }))
    const same = sides.every((s) => s.w === sides[0].w && s.c === sides[0].c)
    if (same && sides[0].w > 0 && !transparent(sides[0].c)) {
      const w = sides[0].w
      ctx.strokeStyle = sides[0].c
      ctx.lineWidth = w
      roundRect(ctx, grow(b, -w / 2), radii.map((r) => Math.max(0, r - w / 2)) as typeof radii)
      ctx.stroke()
    } else {
      const [t, rt, bt, l] = sides
      const fill = (s: { w: number; c: string }, x: number, y: number, w: number, h: number) => {
        if (s.w > 0 && !transparent(s.c)) {
          ctx.fillStyle = s.c
          ctx.fillRect(x, y, w, h)
        }
      }
      fill(t, b.x, b.y, b.width, t.w)
      fill(bt, b.x, b.y + b.height - bt.w, b.width, bt.w)
      fill(l, b.x, b.y, l.w, b.height)
      fill(rt, b.x + b.width - rt.w, b.y, rt.w, b.height)
    }

    if (cs.outlineStyle !== 'none' && px(cs.outlineWidth) > 0 && !transparent(cs.outlineColor)) {
      const w = px(cs.outlineWidth)
      const d = px(cs.outlineOffset) + w / 2
      ctx.strokeStyle = cs.outlineColor
      ctx.lineWidth = w
      roundRect(ctx, grow(b, d), radii.map((r) => r + d) as typeof radii)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  /** an absolutely placed ::before/::after with no text (the Location bars) */
  private pseudo(el: Element, b: Box, which: '::before' | '::after', alpha: number) {
    const ps = this.view.getComputedStyle(el, which)
    if (!ps.content || ps.content === 'none' || ps.content === 'normal' || ps.display === 'none' || ps.position !== 'absolute') return
    const num = (v: string, of: number) => (v === 'auto' || v === '' ? NaN : v.endsWith('%') ? (px(v) / 100) * of : px(v))
    const left = num(ps.left, b.width), right = num(ps.right, b.width), top = num(ps.top, b.height), bottom = num(ps.bottom, b.height)
    let width = num(ps.width, b.width), height = num(ps.height, b.height)
    if (isNaN(width)) width = b.width - (left || 0) - (right || 0)
    if (isNaN(height)) height = b.height - (top || 0) - (bottom || 0)
    const x = !isNaN(left) ? b.x + left : b.x + b.width - right - width
    const y = !isNaN(top) ? b.y + top : b.y + b.height - bottom - height
    this.box({ x, y, width, height }, ps, alpha * px(ps.opacity || '1'))
  }

  /** text: each character drawn where the browser laid it out */
  private text(node: Text, cs: CSSStyleDeclaration, alpha: number) {
    const data = node.data
    if (!data.trim()) return
    const ctx = this.ctx
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
    ctx.fillStyle = cs.color
    ctx.globalAlpha = alpha
    ctx.textBaseline = 'alphabetic'
    const ascent = ctx.measureText('Hg').fontBoundingBoxAscent
    const range = node.ownerDocument.createRange()
    const upper = cs.textTransform === 'uppercase'
    for (let i = 0; i < data.length; ) {
      const code = data.codePointAt(i)!
      const len = code > 0xffff ? 2 : 1
      const ch = String.fromCodePoint(code)
      if (ch.trim()) {
        range.setStart(node, i)
        range.setEnd(node, i + len)
        const rect = range.getClientRects()[0]
        if (rect && rect.width > 0) ctx.fillText(upper ? ch.toUpperCase() : ch, rect.left, rect.top + ascent)
      }
      i += len
    }
    ctx.globalAlpha = 1
  }

  /** a select shows its chosen option and a chevron; an input shows its value */
  private control(el: HTMLSelectElement | HTMLInputElement, b: Box, cs: CSSStyleDeclaration, alpha: number) {
    const ctx = this.ctx
    const isSelect = el.tagName.toLowerCase() === 'select'
    const label = isSelect ? ((el as HTMLSelectElement).selectedOptions[0]?.text ?? '') : el.value
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
    ctx.fillStyle = cs.color
    ctx.globalAlpha = alpha
    const m = ctx.measureText('Hg')
    const baseline = b.y + (b.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent
    ctx.fillText(label, b.x + px(cs.borderLeftWidth) + px(cs.paddingLeft), baseline)
    if (isSelect) {
      const cx = b.x + b.width - px(cs.paddingRight) - 6
      const cy = b.y + b.height / 2
      ctx.strokeStyle = cs.color
      ctx.lineWidth = 1.6
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(cx - 4.5, cy - 2.25)
      ctx.lineTo(cx, cy + 2.25)
      ctx.lineTo(cx + 4.5, cy - 2.25)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  /**
   * SVG: drawn as an image with each element's computed paint written in, at the canvas's resolution.
   * Its text is left out of the image and drawn here instead, so it uses the page's web fonts.
   */
  private async svg(el: SVGSVGElement, b: Box, alpha: number) {
    if (b.width <= 0 || b.height <= 0) return
    const clone = el.cloneNode(true) as SVGSVGElement
    const originals = [el, ...Array.from(el.querySelectorAll('*'))]
    const copies = [clone, ...Array.from(clone.querySelectorAll('*'))]
    const texts: { text: string; rect: DOMRect; cs: CSSStyleDeclaration }[] = []
    const PAINT = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'opacity']
    originals.forEach((orig, i) => {
      const copy = copies[i]
      const cs = this.view.getComputedStyle(orig)
      if (i > 0 && (cs.display === 'none' || cs.visibility === 'hidden')) {
        copy.setAttribute('data-drop', '')
        return
      }
      if (orig.tagName.toLowerCase() === 'text') {
        texts.push({ text: orig.textContent ?? '', rect: orig.getBoundingClientRect(), cs })
        copy.setAttribute('data-drop', '')
        return
      }
      copy.setAttribute('style', PAINT.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';'))
    })
    clone.querySelectorAll('[data-drop]').forEach((n) => n.remove())
    const s = this.place.scale
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.setAttribute('width', String(Math.round(b.width * s)))
    clone.setAttribute('height', String(Math.round(b.height * s)))
    if (!clone.getAttribute('viewBox')) clone.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`)
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }))
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      this.ctx.globalAlpha = alpha
      this.ctx.drawImage(img, b.x, b.y, b.width, b.height)
    } finally {
      URL.revokeObjectURL(url)
    }
    const ctx = this.ctx
    for (const t of texts) {
      ctx.font = `${t.cs.fontStyle} ${t.cs.fontWeight} ${t.cs.fontSize} ${t.cs.fontFamily}`
      ctx.fillStyle = t.cs.fill
      ctx.globalAlpha = alpha * px(t.cs.opacity || '1')
      ctx.fillText(t.text, t.rect.left, t.rect.top + ctx.measureText('Hg').fontBoundingBoxAscent)
    }
    ctx.globalAlpha = 1
  }
}

/** The site's backdrop (Backdrop.tsx): soft light from the top left, with fine grain */
export function backdrop(ctx: Ctx, width: number, height: number) {
  const stops: [number, string][] = [[0, '#f8f9fa'], [18, '#f5f6f7'], [38, '#f0f1f2'], [58, '#eaebed'], [78, '#e4e6e8'], [100, '#dfe1e3']]
  // radial-gradient(150% 140% at 0% 0%): an ellipse, drawn as a circle squashed vertically
  const rx = width * 1.5, ry = height * 1.4
  ctx.save()
  ctx.scale(1, ry / rx)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx)
  stops.forEach(([at, c]) => g.addColorStop(at / 100, c))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, width, (height * rx) / ry)
  ctx.restore()
  // grain, which also hides banding in the gradient
  const image = ctx.getImageData(0, 0, width, height)
  const d = image.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 7
    d[i] += n
    d[i + 1] += n
    d[i + 2] += n
  }
  ctx.putImageData(image, 0, 0)
}
