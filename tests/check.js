import assert from 'node:assert/strict'
import { machines, upgrades, cap } from '../src/config.js'
import { Game, price, quote, power, choose, preview, fresh } from '../src/economy.js'
import { materials } from '../src/materials.js'
import { save, readSave, validate, resume, key } from '../src/save.js'
let checks = 0
function ok(test, why) {
  assert.ok(test, why)
  checks++
}
function near(x, y, why) {
  ok(Math.abs(x - y) <= Math.max(1, Math.abs(y)) * 1e-10, why + ' ' + x + ' vs ' + y)
}
const game = new Game(),
  s = game.s
ok(!s.cash && !game.p.total && s.levels[0] === 1, 'manual start')
game.tick(100)
ok(!s.cash, 'no income while idle')
for (let i = 0; i < 13; i++) {
  ok(game.strike(), 'manual hit')
  ok(!game.strike(), 'cooldown')
  game.tick(0.46)
}
ok(s.stats.broken && s.damage < 8, 'fracture and reload')
const hit = game.p.manual
ok(game.buy(machines[0]) && game.p.manual > hit, 'hammer')
s.cash = 1e87
ok(game.buy(machines[0], 8) && game.p.total > 0, 'auto Lv 10')
for (const d of machines.slice(1)) {
  const prev = game.p.total
  ok(game.buy(d) && game.p.total > prev && game.p.dps[d.i] > 0, d.name)
}
for (const d of [...machines, ...upgrades]) {
  for (let l of [d.upgrade || d.i ? 0 : 1, 5, 9, 10, 24, 49, 99, 199, 300]) {
    for (let n of [1, 10, 25, 100]) {
      if (l + n > (d.max || cap)) continue
      const cost = price(d, l, n),
        singles = Array.from({ length: n }, (_, j) => price(d, l + j)).reduce((a, b) => a + b)
      near(cost, singles, 'bulk ' + d.name)
      const state = fresh()
      ;(d.upgrade ? state.mods : state.levels)[d.i] = l
      state.cash = cost * 1.00001
      ok(quote(state, d, Infinity).n === n, 'MAX ' + d.name + ' ' + l + ' ' + n)
      state.cash = cost * 0.9999
      ok(!quote(state, d, n).ok, 'unaffordable')
    }
  }
}
s.levels[1] = 200
game.refresh()
for (const d of upgrades) {
  const before = { ...game.p },
    p = preview(s, d, 1)
  const changed = materials.some((m) => {
    const q = power(s, m.i)
    s.mods[d.i]++
    const after = power(s, m.i)
    s.mods[d.i]--
    return q.projected !== after.projected || q.offline !== after.offline || q.income !== after.income
  })
  ok(changed, d.name)
  ok(game.buy(d), d.name)
}
for (const m of materials.filter((m) => !m.special)) {
  s.found = 39
  game.select(m.i)
  ok(game.p.income > 0 && s.material === m.i, 'select ' + m.name)
}
ok(
  materials.filter((m) => !m.special).every((m) => power(s, m.i).income <= power(s, choose(s)).income),
  'auto selects best income',
)
s.cash = 0
const copy = structuredClone(s),
  offline = new Game(copy)
const r = resume(offline, s.stamp + 3600 * 1000)
ok(r.earned > 0 && r.seconds === 3600, 'offline')
ok(!resume(offline, copy.stamp).earned, 'no duplicate')
ok(resume(offline, copy.stamp + 1e9).seconds === offline.p.offline, 'offline cap')
const db = new Map()
globalThis.localStorage = { getItem: (k) => db.get(k), setItem: (k, v) => db.set(k, v) }
save(s, true)
const raw = JSON.stringify(s)
save(s)
ok(readSave().cash === s.cash, 'save load')
db.set(key, 'invalid')
ok(JSON.stringify(readSave()) === raw, 'backup')
for (const patch of [
  { cash: -1 },
  { levels: [] },
  { version: 99 },
  { material: 43 },
  { stats: null },
  { mods: [1] },
  { phase: [1] },
  { critMeter: -1 },
]) {
  assert.throws(() => validate({ ...s, ...patch }))
  checks++
}
const extreme = fresh()
extreme.levels.fill(cap)
extreme.mods = upgrades.map((d) => d.max)
const high = new Game(extreme)
high.tick(43200, true)
validate(JSON.stringify(extreme))
ok(extreme.cash > 1e30, 'extreme values')
console.log(checks + ' checks passed')
const start = fresh()
start.levels = [21, 16, 11, 6, 3, 1, 1, 1, 1, 1, 1, 1, ...Array(6).fill(0)]
const whole = new Game(structuredClone(start)),
  stepped = new Game(structuredClone(start))
whole.tick(120, true)
for (let i = 0; i < 7200; i++) stepped.tick(1 / 60, true)
near(whole.s.stats.damage, stepped.s.stats.damage, 'batched vs live damage')
near(whole.s.stats.broken, stepped.s.stats.broken, 'batched vs live destruction')
near(whole.s.cash, stepped.s.cash, 'batched vs live earnings')
console.log('Live and offline comparison passed')
const legacy = structuredClone(start)
legacy.version = 1
for (const k of ['levels', 'phase', 'critMeter']) legacy[k].length = 12
legacy.collection.length = 25
for (const k of ['drive', 'rare', 'history', 'sampleCash', 'sampleTime']) delete legacy[k]
for (const k of ['battery', 'monitor', 'decor']) delete legacy.settings[k]
legacy.cash = 19873
const migrated = validate(JSON.stringify(legacy))
ok(
  migrated.version === 3 &&
    migrated.cash === 19873 &&
    migrated.levels.slice(0, 12).join() == legacy.levels.join(),
  'legacy migration',
)
migrated.settings.decor = 5
validate(JSON.stringify(migrated))
const motor = new Game(migrated)
motor.tick(90)
ok(motor.activate() && !motor.activate() && motor.s.drive.left === 12, 'manual activation')
motor.tick(12)
ok(!motor.s.drive.left && motor.s.drive.seconds === 12, 'duration')
motor.s.cash = 1e10
for (let i = 0; i < 6; i++) ok(motor.fit(i) && !motor.fit(i), 'equipment')
const shadow = new Game(structuredClone(motor.s))
motor.tick(500)
resume(shadow, shadow.s.stamp + 500000)
near(shadow.s.cash, motor.s.cash, 'overdrive and rare offline equality')
ok(shadow.s.drive.uses > 4 && shadow.s.rare.log.length > 1, 'auto activation and rare discovery')
ok(motor.s.history.length === 120 && new Set(motor.s.history).size > 1, 'income history')
for (let i = 0; i < 6; i++) {
  const a = new Game(structuredClone(start)),
    b = new Game(structuredClone(start))
  a.s.rare.type = i
  a.tick(6)
  b.tick(6)
  ok(a.s.cash > b.s.cash || a.s.stats.damage > b.s.stats.damage, 'variant ' + i)
}
for (const patch of [{ drive: null }, { rare: null }, { history: [-2] }])
  assert.throws(() => validate({ ...migrated, ...patch }))
console.log(checks + ' checks plus invalid-save rejection and stage 5 persistence passed')
