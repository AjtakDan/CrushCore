import assert from 'node:assert/strict'
import { Game, fresh } from '../src/economy.js'
import {
  save,
  readSave,
  validate,
  resume,
  checkpoint,
  encode,
  status,
  key,
  backup,
  copies,
} from '../src/save.js'

const data = new Map()
globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
const v1 = fresh()
v1.version = 1
for (const k of ['levels', 'phase', 'critMeter']) v1[k].length = 12
for (const k of ['settings', 'rare', 'history', 'drive', 'sampleTime', 'sampleCash']) delete v1[k]
v1.collection.length = 25
const original = JSON.stringify(v1)
data.set(key, original)
const s = readSave()
assert.equal(s.version, 3)
assert.equal(s.levels.length, 18)
assert.equal(s.settings.quality, 'BALANCED')
assert(save(s))
assert.equal(data.get(key + '-original'), original)
for (let i = 1; i <= 5; i++) {
  s.cash = i
  assert(save(s))
}
assert.deepEqual(
  copies()
    .slice(0, 3)
    .map((x) => x.state.cash),
  [4, 3, 2],
)
assert(checkpoint(s))
assert.equal(validate(data.get(key + '-rebuild')).cash, 5)
const tampered = JSON.parse(encode(s))
tampered.payload = tampered.payload.replace('"cash":5', '"cash":5000')
assert.throws(() => validate(tampered))
data.set(key, JSON.stringify(tampered))
assert(!save(s))
assert(status.conflict)
assert.equal(readSave().cash, 4)
assert(status.recovery)
assert(!save(s, true))
assert.equal(data.get(key), JSON.stringify(tampered))
assert(save(validate(data.get(backup)), true, Date.now(), true))
assert.equal(readSave().cash, 4)
assert.equal(data.get(key + '-damaged'), JSON.stringify(tampered))
data.clear()
data.set(key, '{"version":4}')
readSave()
assert(status.recovery)
assert(!save(fresh()))
assert.equal(data.get(key), '{"version":4}')
const g = new Game()
g.s.levels.fill(310)
g.refresh()
g.tick(28)
assert(g.rebuild())
assert(!g.select(39))
g.s.levels[0] = 10
g.refresh()
const result = resume(g, g.s.stamp + 90000)
assert(result.earned > 0)
assert(Math.abs(result.earned - g.s.cash) < 1e-5)
console.log(
  'Version 1 defaults, integrity, rotating and protected backups, stale writers, recovery and post-rebuild accounting passed',
)
