/**
 * Rebuilds the brands deck PDF from the live page: `npm run deck` (macOS, needs Google Chrome).
 *
 * A hidden Chrome opens quenifer.com/brands at 1325 × 745 (the width of the original screenshots), scaled
 * so the pictures are 2560 × 1440, with the
 * Export PDF buttons hidden, and captures:
 *   1. section 1            full screen
 *   2. Account Analytics    full screen (Location tab)
 *   3. Audience + Followers' active times tabs, close-ups, laid side by side (audience.js)
 *   4. Brand Rates          full screen (the estimate below the cards hidden)
 *   5. View Bonus Estimate  close-up with the contact line, centred (estimate.js)
 * then makes them one landscape PDF in public/brands/. Visitors' exports are drawn live in the browser
 * (src/deck/); this file is their fallback, and its page 1 is their cover (public/brands/deck-cover.jpg).
 * Deploy as usual afterwards (commit + push).
 *
 *   npm run deck                     from the live site
 *   npm run deck -- <url>            from another address, e.g. the dev server
 */
import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..', '..')
const URL_ = process.argv[2] || `https://quenifer.com/brands/?fresh=${Date.now()}`
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PDF = join(ROOT, 'public', 'brands', 'queniferlung-brand-partnerships.pdf')
const W = 1325, H = 745, SCALE = 2560 / W, PORT = 9333
const out = mkdtempSync(join(tmpdir(), 'brands-deck-'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// --- a hidden Chrome with its own empty profile ---------------------------------------------
const profile = mkdtempSync(join(tmpdir(), 'brands-deck-chrome-'))
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' })
const cleanup = () => { chrome.kill(); try { rmSync(profile, { recursive: true, force: true }) } catch {} }
process.on('exit', cleanup)

let target
for (let i = 0; i < 50 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page') } catch {}
  if (!target) await sleep(200)
}
if (!target) throw new Error('Chrome did not start')

// --- the DevTools protocol, over Node's built-in WebSocket ------------------------------------
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j })
let id = 0
const waiting = new Map()
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id) } }
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const n = ++id
  waiting.set(n, (d) => (d.error ? reject(new Error(`${method}: ${d.error.message}`)) : resolve(d.result)))
  ws.send(JSON.stringify({ id: n, method, params }))
})
const js = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value
const key = (k, code) => send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, windowsVirtualKeyCode: code })
  .then(() => send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: code }))
const shot = async (name, clip) => {
  const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, ...(clip && { clip: { ...clip, scale: 1 } }) })
  writeFileSync(join(out, `${name}.png`), Buffer.from(data, 'base64'))
}
// the section showing now (the swap sections that are not aria-hidden)
const at = () => js(`[...document.querySelectorAll('main > section')].findIndex((s) => s.getAttribute('aria-hidden') !== 'true')`)
const goTo = async (n) => {
  for (let i = 0; i < 8 && (await at()) !== n; i++) { await key('ArrowDown', 40); await sleep(1400) }
  if ((await at()) !== n) throw new Error(`could not reach section ${n + 1}`)
}
// an element's box, grown by `pad` CSS pixels, from the top of one element to the bottom of another
const box = (fromSel, toSel, pad = 40) => js(`(() => {
  const a = document.querySelector(${JSON.stringify(fromSel)}).getBoundingClientRect()
  const b = document.querySelector(${JSON.stringify(toSel)}).getBoundingClientRect()
  const x = Math.min(a.left, b.left) - ${pad}, y = a.top - ${pad}
  return { x, y, width: Math.max(a.right, b.right) + ${pad} - x, height: b.bottom + ${pad} - y }
})()`)

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: SCALE, mobile: false })
await send('Page.navigate', { url: URL_ })
await sleep(2500)
await js('document.fonts.ready.then(() => true)')
// the Export PDF buttons and the section marker stay out of the pictures
await js(`(() => { const s = document.createElement('style'); s.textContent = '.export-btn, .export-inline, .swap-dot { visibility: hidden !important; }'; document.head.append(s); return true })()`)
await sleep(2500) // the carousel settles

console.log('1/5 section 1'); await shot('1-brand-partnerships')

await goTo(1); await sleep(7000) // the analytics intro and count-ups finish
console.log('2/5 Account Analytics'); await shot('2-account-analytics')

const tab = (label) => js(`(() => { [...document.querySelectorAll('main > section')][1].querySelectorAll('.aud-tabs [role=tab]').forEach((b) => { if (b.textContent.includes(${JSON.stringify(label)})) b.click() }); return true })()`)
const panel = `main > section:nth-of-type(2) .aud`
// the "Last 28 days" row under the tabs stays out of these close-ups
const hideKpis = (on) => js(`(() => { document.querySelectorAll('${panel} .aud-range, ${panel} .aud-kpis').forEach((e) => (e.style.visibility = ${on} ? 'hidden' : '')); return true })()`)
await hideKpis(true)
await tab('Audience'); await sleep(1200)
console.log('3/5 Audience'); await shot('audience', await box(`${panel} .aud-tabs`, `${panel} .aud-panel > *`))
await tab('active times'); await sleep(1200)
await shot('active-times', await box(`${panel} .aud-tabs`, `${panel} .aud-panel > *`))
await tab('Location')
await hideKpis(false)

await goTo(2); await sleep(1500)
await js(`(() => { const s = document.querySelector('main > section:last-of-type'); s.scrollTop = 0; s.querySelector('.bonus').parentElement.style.visibility = 'hidden'; return true })()`)
await sleep(500)
console.log('4/5 Brand Rates'); await shot('4-brand-rates')
await js(`(() => { const s = document.querySelector('main > section:last-of-type'); const e = s.querySelector('.bonus').parentElement; e.style.visibility = ''; e.scrollIntoView({ block: 'center' }); return true })()`)
await sleep(800)
console.log('5/5 View Bonus Estimate'); await shot('estimate', await box('main > section:last-of-type .bonus', 'main > section:last-of-type .rates-contact'))
ws.close()
cleanup()

// --- compose pages 3 and 5, then the PDF (JXA scripts beside this one) --------------------------
const jxa = (script, ...args) => execFileSync('osascript', ['-l', 'JavaScript', join(HERE, script), ...args], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
jxa('audience.js', out, out); jxa('to8.js', join(out, '3-audience.png'))
jxa('estimate.js', out, out); jxa('to8.js', join(out, '5-view-bonus-estimate.png'))
const pages = ['1-brand-partnerships', '2-account-analytics', '3-audience', '4-brand-rates', '5-view-bonus-estimate'].map((p) => join(out, `${p}.png`))
console.log(jxa('pdf.js', join(out, 'deck.pdf'), ...pages))
copyFileSync(join(out, 'deck.pdf'), PDF)
// page 1 is also the cover of the deck drawn in the browser on export (src/deck/exportDeck.ts)
execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '90', '-z', '1440', '2560', pages[0], '--out', join(ROOT, 'public', 'brands', 'deck-cover.jpg')], { stdio: 'ignore' })
console.log(`PDF: ${PDF}\npages: ${out}`)
