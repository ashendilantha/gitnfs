import test from 'node:test'
import assert from 'node:assert/strict'
import { grid, stepPair } from '../src/contact.ts'
import { demo } from '../src/calendar.ts'
import { course } from '../src/course.ts'
import { HZ } from '../src/drive.ts'
import { packCar, unpackCar } from '../src/race.ts'
const t = course(demo())
const idle = { turn: 0, gas: false, brake: false, drift: false }
for (const seat of [0, 1])
  for (const boost of [true, false]) {
    test('Private race: rear driver ' + seat + ' attacks with nitro ' + boost, () => {
      const m = grid(),
        a = m.cars[seat],
        b = m.cars[1 - seat]
      Object.assign(a, { u: 0, s: 40, v: 48 })
      Object.assign(b, { u: 0, s: 46, v: 22 })
      const keys = [idle, idle]
      keys[seat] = { ...idle, gas: true, nitro: boost }
      keys[1 - seat] = { ...idle, gas: true, nitro: !boost }
      for (let i = 0; i < 18 && !b.respawnAt; i++) stepPair(m, t, keys)
      assert.equal(a.respawnAt, 0)
      assert.equal(a.knockdowns, Number(boost))
      if (!boost) return assert.equal(b.respawnAt, 0)
      assert.equal(unpackCar(packCar(b)).respawnAt, b.ticks + 5 * HZ)
      for (let i = 0; i < 5 * HZ; i++) stepPair(m, t, [idle, idle])
      assert.equal(b.respawnAt, 0)
      assert.equal(b.immuneUntil, b.ticks + HZ)
      assert.equal(a.knockdowns, 1)
    })
  }
