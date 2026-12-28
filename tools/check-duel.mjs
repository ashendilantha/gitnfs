import assert from 'node:assert/strict'
import { browser } from './browser.mjs'
import { unpackCar } from '../src/race.ts'

const b = await browser()
try {
  const pages = await Promise.all([b.newPage(), b.newPage()])
  const [host, guest] = pages
  const frames = []
  const boosted = new Set()
  const errors = []
  pages.forEach((page, i) => {
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('websocket', (ws) => {
      if (!ws.url().endsWith('/api/race')) return
      ws.on('framereceived', ({ payload }) => {
        const packet = JSON.parse(payload)
        if (packet.t === 'frame' && unpackCar(packet.cars[0]).nitroActive) boosted.add(i)
        if (packet.t === 'frame') frames[i] = packet.cars.map((v) => unpackCar(v).s)
      })
    })
  })
  await host.goto(process.argv[2] || 'http://127.0.0.1:4267')
  await host.click('.online')
  await host.click('[data-do=example]')
  await guest.goto(await host.locator('dialog input').inputValue())
  await guest.click('[data-pit=join]')
  await host.click('[data-pit=ready]')
  await Promise.all(pages.map((p) => p.keyboard.down('w')))
  await host.keyboard.down('Space')
  for (let n = 0; n < 50; n++) {
    await host.waitForTimeout(500)
    if (pages.every((_, i) => frames[i]?.every((s) => s > 70))) break
  }
  assert.equal(boosted.size, 2)
  await guest.keyboard.press('p')
  await guest.click('[data-pit=effects]')
  assert.equal(await guest.innerText('[data-pit=effects]'), 'Effects: Off')
  await guest.click('[data-pit=resume]')
  await host.keyboard.press('p')
  assert.equal(await host.innerText('[data-pit=effects]'), 'Effects: On')
  assert.deepEqual(errors, [])
  console.log('Distances received by each browser', frames)
  assert.ok(pages.every((_, i) => frames[i]?.every((s) => s > 70)))
} finally {
  await b.close()
}
