import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { audit } from './check.mjs'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
const b = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const out = '../evidence/'
mkdirSync(out, { recursive: true })
const report = { browser: b.version(), runs: [] }
try {
  for (const [width, height, touch] of [
    [1440, 900, false],
    [1920, 1080, false],
    [1024, 768, true],
    [390, 844, true],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      deviceScaleFactor: 1,
    })
    const errors = [],
      requests = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 250))
    })
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) requests.push(r.url())
    })
    p.setDefaultTimeout(5000)
    await p.goto(pathToFileURL('dist/index.html').href)
    const wait = () =>
      p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
    const state = () => p.evaluate(() => window.molensReport())
    const click = (id) => (touch ? p.tap('#' + id) : p.click('#' + id))
    const shot = async (name) => {
      await wait()
      await p.screenshot({ path: out + name + '.png', fullPage: true, animations: 'disabled' })
    }
    await wait()
    const base = await state()
    assert(base.triangles > 1000)
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await shot('initial-' + width)
    const box = await p.locator('#model').boundingBox()
    const png = PNG.sync.read(await p.screenshot({ clip: box }))
    let white = 0
    for (let n = 0; n < png.data.length; n += 4)
      if (png.data[n] > 220 && png.data[n + 1] > 220 && png.data[n + 2] > 220) white++
    assert(white > png.width * png.height * 0.012, 'Missing visible hydrogen spheres')
    const [x, y] = base.screen.H1,
      point = { x: box.x + x, y: box.y + y }
    if (touch) await p.touchscreen.tap(point.x, point.y)
    else await p.mouse.click(point.x, point.y)
    assert.equal((await state()).selected, 'H1')
    assert(await p.locator('#dotH1.marked').count())
    await click('clear')
    const cx = box.x + box.width / 2,
      cy = box.y + box.height / 2
    if (touch) {
      const cdp = await p.context().newCDPSession(p)
      const send = (type, ...xs) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: xs.map((x, id) => ({ id, x, y: cy })),
        })
      await send('touchStart', cx)
      await send('touchMove', cx + 36)
      await send('touchEnd')
      await send('touchStart', cx - 32, cx + 32)
      await send('touchMove', cx - 64, cx + 64)
      await send('touchEnd')
    } else {
      await p.mouse.move(cx, cy)
      await p.mouse.down()
      await p.mouse.move(cx + 70, cy + 30, { steps: 6 })
      await p.mouse.up()
      await p.mouse.wheel(0, -100)
    }
    await wait()
    const changed = await state()
    assert.notDeepEqual(base.eye, changed.eye)
    assert.notEqual(base.zoom, changed.zoom)
    assert.deepEqual(base.xyz, changed.xyz)
    await click('reset')
    await click('spin')
    await p.waitForTimeout(650)
    const start = await p.evaluate(() => performance.now())
    await p.waitForTimeout(3100)
    const spin = await state()
    const times = spin.frames.filter((t) => t >= start)
    const fps = Number((((times.length - 1) * 1000) / (times.at(-1) - times[0])).toFixed(2))
    console.log(width, 'FPS', fps, 'frames', times.length)
    assert.deepEqual(spin.xyz, base.xyz)
    assert.notDeepEqual(spin.eye, base.eye)
    await click('reset')
    await click('axial')
    await click('swap')
    assert((await state()).eye[2] < -8.99)
    await click('eclipse')
    await click('dotH4')
    assert.equal((await state()).selected, 'H4')
    await click('dotH1')
    assert.equal((await state()).selected, 'H1')
    await click('reset')
    if (width === 1440) {
      const samples = await p.evaluate(() => {
        const result = []
        const read = () =>
          Object.fromEntries(
            Array.from(document.querySelectorAll('#heads .node'), (g) => {
              const m = g.transform.baseVal.getItem(0).matrix
              return [g.id.slice(3), [m.e, m.f]]
            }),
          )
        const slider = document.querySelector('#rot'),
          swap = document.querySelector('#swap')
        for (let n = 0; n <= 360; n += 10) {
          slider.value = String(n)
          slider.dispatchEvent(new Event('input'))
          const { angle, xyz } = window.molensReport(),
            front = read()
          swap.click()
          const back = read()
          swap.click()
          result.push({
            angle,
            xyz,
            front,
            back,
            phase: document.querySelector('#phase').textContent,
            torsion: parseFloat(document.querySelector('#torsion').textContent),
          })
        }
        return result
      })
      audit(samples)
      writeFileSync(out + 'samples.json', JSON.stringify(samples) + '\n')
      await click('reset')
      await click('numbers')
      for (const id of Object.keys(base.xyz)) {
        const key = id === 'C1' ? 'near' : id === 'C2' ? 'far' : 'dot' + id

        await click(key)
        await wait()
        assert.equal((await state()).selected, id)
        assert.equal(await p.textContent('#tags .marked'), id)
        await click('clear')
        await p.locator('#tags button', { hasText: id }).click()
        assert.equal(await p.getAttribute('#' + key, 'aria-pressed'), 'true')
        await click('clear')
      }
      console.log('Bidirectional selection PASS 8/8')
      await click('axial')
      for (let i = 0; i < 7; i++) {
        await p.locator('#marks button').nth(i).click()
        assert.equal((await state()).angle, i * 60)
        await shot('axial-' + i * 60)
      }
      await click('swap')
      await click('dotH4')
      await shot('reverse')
      await click('side')
      await shot('side')
      await click('reset')
      await click('fill')
      await shot('fill')
      await click('help')
      assert(await p.isVisible('#manual'))
      await click('closeHelp')
      await click('reset')
      await click('plus')
      assert.equal((await state()).angle, 61)
      await click('minus')
      await p.evaluate(() => {
        const r = document.querySelector('#rot')
        r.value = '118'
        r.dispatchEvent(new Event('input'))
        r.dispatchEvent(new PointerEvent('pointerup'))
      })
      assert.equal((await state()).angle, 120)
      await click('guide')
      assert(await p.isDisabled('#next'))
      await click('near')
      await click('dotH5')
      await click('next')
      await click('eclipse')
      await click('next')
      await click('stagger')
      await shot('lesson')
      await click('next')
      await click('speed')
      assert.equal((await state()).speed, 2)
      await click('play')
      await p.waitForTimeout(250)
      await click('play')
      const paused = await state()
      assert(!paused.playing && paused.travel > 0)
      await p.waitForTimeout(120)
      assert.equal((await state()).angle, paused.angle)
      await click('play')
      await p.waitForFunction(() => window.molensReport().done, null, { timeout: 12000 })
      assert.equal((await state()).angle, 60)
      await click('next')
      assert.equal((await state()).exercise, -1)
      await click('reset')
      assert.deepEqual((await state()).eye, base.eye)
      console.log('Views, controls and 4 lessons PASS')
    }
    assert.deepEqual(errors, [])
    assert.deepEqual(requests, [])
    report.runs.push({
      width,
      height,
      touch,
      whitePixels: white,
      fps,
      frames: times.length,
      intervalMs: times.at(-1) - times[0],
      errors,
      requests,
    })
    await p.close()
  }
  writeFileSync(out + 'performance.json', JSON.stringify(report, null, 2) + '\n')
  for (const r of report.runs) assert(r.fps >= (r.touch ? 30 : 55), 'FPS at ' + r.width)
  console.log('Offline browser PASS 4 viewports')
} finally {
  await b.close()
}
