import assert from 'node:assert/strict'
import { Game, fresh, power, price } from '../src/economy.js'
import { materials } from '../src/materials.js'
import { variants, boost } from '../src/production.js'
import { upgrades, machines, cap } from '../src/config.js'
import { achievements, research, chambers, perks, shards, rebuildGate } from '../src/progress.js'
import { validate, resume, encode } from '../src/save.js'
const near = (x, y) => assert(Math.abs(x - y) <= Math.max(1, Math.abs(y)) * 1e-8, x + ' vs ' + y)
const copy = (s) => validate(encode(s))
const advanced = (n = 310) => {
  const s = fresh()
  s.levels.fill(n)
  s.rp = 5000
  return new Game(s)
}
assert.equal(achievements.length, 115)
assert.equal(research.length, 42)
assert.equal(materials.length, 43)
assert.equal(machines.length, 18)
assert.equal(chambers.length, 5)
assert.equal(variants.length, 9)
const base = new Game()
assert(!base.activate())
assert(!base.switchChamber(1))
assert(!base.research(0))
assert(!base.rebuild())
assert(!base.perk(0))
assert(!base.select(40))
assert(!base.buy(machines[0], 0.5))
assert.equal(shards({ runPeak: rebuildGate - 1e10 }), 0)
assert.equal(shards({ runPeak: rebuildGate }), 4)
const science = advanced()
assert(!science.research(1))
const initial = science.s.rp
for (const node of research) {
  assert(science.research(node.i), node.name)
  assert(!science.research(node.i))
}
assert.equal(science.s.rp, initial - research.reduce((a, b) => a + b.cost, 0))
assert.equal(science.p.offline, 6 * 3600)
science.s.drive.charge = 90
science.tick(0.5, true)
assert.equal(science.s.drive.left, 13.5)
assert.equal(boost(science.s), 2.65)
assert.equal(science.s.drive.uses, 1)
science.tick(13.5, true)
assert.equal(science.s.drive.left, 0)
assert.equal(science.s.drive.charge, 5)
assert(science.s.stats.crit > 0)
const s = science.s
const rating = power(s, 0).rating
for (const m of materials) near(power(s, m.i).rating, rating)
assert.equal(s.open, 5)
for (const i of [1, 2, 3, 4, 0]) {
  assert(science.switchChamber(i))
  assert.equal(s.chamber, i)
  assert(chambers[i].accepts(materials[s.material]))
  const p = science.p
  near(
    p.income,
    p.background.reduce((a, b) => a + b),
  )
  near(p.background[i], p.total * (p.pay + p.bonus / materials[s.material].hp))
  assert.equal(p.lines.length, 4)
  assert(p.lines.every((line) => line.dps > 0 && chambers[line.i].accepts(materials[line.stock])))
  const amount = s.stats.earned
  science.tick(3)
  assert(s.stats.earned > amount)
  assert(p.lines.every((line) => s.records[line.stock].earned > 0))
  copy(s)
}
for (const special of [40, 41, 42]) {
  const prior = s.material
  s.special.next = 0.2
  science.tick(0.3)
  assert.equal(s.material, special)
  assert(!science.rebuild() && !science.switchChamber(1) && !science.select(0))
  const restored = new Game(copy(s))
  science.tick(15)
  restored.tick(15, true)
  assert.equal(s.material, prior)
  assert.equal(s.special.left, 0)
  assert(s.collection[special] > 0)
  assert(s.records[special].best > 0 && s.records[special].date)
  near(s.stats.earned, restored.s.stats.earned)
  near(s.collection[special], restored.s.collection[special])
}
assert.equal(s.special.done, 3)
// The previous block stays intact while the contract runs.
const parked = advanced()
parked.select(33)
parked.s.damage = 0.82 * materials[33].hp
const damage = parked.s.damage
parked.encounter(true)
const returning = new Game(copy(parked.s))
returning.tick(15, true)
assert.equal(returning.s.material, 33)
assert.equal(returning.s.damage, damage)
// Mature automation in fixed steps, independent of display frequency.
for (const strategy of ['balanced', 'income', 'discovery']) {
  const state = copy(s)
  state.cash = 1e21
  Object.assign(state.rules, { strategy, machines: true, upgrades: true, parts: true, reserve: 0.45 })
  state.special.next = 31
  state.rare.left = 2
  const idle = new Game(copy(state)),
    live = new Game(copy(state))
  const result = resume(idle, state.stamp + 360000)
  for (let i = 0; i < 21600; i++) live.tick(1 / 60)
  assert(result.seconds === 360 && result.earned > 0)
  assert(idle.s.rules.count > 0 && idle.s.drive.parts.every(Boolean))
  assert(!idle.s.rebuilds && !idle.s.shards)
  assert.deepEqual(idle.s.levels, live.s.levels)
  assert.deepEqual(idle.s.mods, live.s.mods)
  assert.deepEqual(idle.s.rare.counts, live.s.rare.counts)
  near(idle.s.stats.broken, live.s.stats.broken)
  near(idle.s.stats.earned, live.s.stats.earned)
  near(idle.s.cash, live.s.cash)
  assert.equal(idle.s.rp, live.s.rp)
  assert.equal(idle.s.special.done, live.s.special.done)
  copy(idle.s)
}
// Saving for a larger order must not spend any permanent currencies.
const saver = new Game()
Object.assign(saver.s.rules, { machines: true, reserve: 0.9 })
saver.s.tech[14] = saver.s.tech[15] = saver.s.tech[17] = true
saver.s.cash = 100
saver.tick(10)
assert.equal(saver.s.cash, 100)
saver.s.cash = 200
saver.tick(10)
near(saver.s.cash, 200 - price(machines[0], 1))
assert.equal(saver.s.rules.count, 1)
// All nine variants improve the baseline. A natural run also logs records.
for (let i = 0; i < variants.length; i++) {
  const a = advanced(25),
    b = advanced(25)
  a.s.rare.type = i
  a.tick(6, true)
  b.tick(6, true)
  assert(a.s.cash > b.s.cash || a.s.stats.damage > b.s.stats.damage)
}
const rare = advanced()
rare.select(3)
rare.s.rare.left = 0.1
rare.tick(6)
const v = rare.s.rare.type
assert(v >= 0 && rare.s.rare.counts[v] === 1 && rare.s.records[rare.s.material].variants[v] === 1)
assert(rare.s.rare.best[v] > 0 && rare.s.rare.broken[v] > 0)
const fork = copy(s),
  grant = shards(s)
assert(grant >= 4)
assert(science.rebuild())
assert.equal(s.levels[0], 1)
assert.equal(
  s.levels.slice(1).reduce((a, b) => a + b),
  0,
)
assert.equal(s.shards, grant)
assert.equal(s.rebuilds, 1)
assert.equal(s.chamber, 0)
assert.equal(s.open, 5)
assert.equal(s.drive.charge, 0)
assert.deepEqual(s.drive.parts, fork.drive.parts)
assert.deepEqual(s.tech, fork.tech)
assert.deepEqual(s.collection, fork.collection)
assert.deepEqual(s.records, fork.records)
assert.deepEqual(s.settings, fork.settings)
assert(!science.rebuild())
assert(science.perk(6) && !science.perk(6))
assert(science.perk(0))
s.levels.fill(300)
science.refresh()
assert(science.rebuild())
assert.equal(s.cash, 250)
assert.equal(s.levels[0], 10)
assert(s.material <= science.p.limit)
assert(s.achievements.filter(Boolean).length > 20)
copy(s)
for (const patch of [
  { rp: -1 },
  { records: [] },
  { achievements: [true] },
  { open: 0 },
  { chamber: 9 },
  { rules: { ...s.rules, reserve: 1.1 } },
  { special: { ...s.special, left: 12 } },
  { tech: research.map((x) => x.i === 6) },
  { shards: -1 },
  { perks: perks.map((p) => p.max + 1) },
  { contracts: [1, 1, 1, 1, 2] },
])
  assert.throws(() => validate({ ...s, ...patch }))
const extreme = advanced(cap)
extreme.s.mods = upgrades.map((d) => d.max)
extreme.s.tech.fill(true)
extreme.s.perks = perks.map((p) => p.max)
extreme.s.rebuilds = 10
extreme.refresh()
assert.equal(extreme.s.found, 39)
extreme.tick(extreme.p.offline, true)
assert(extreme.s.cash > 1e50)
copy(extreme.s)
console.log(
  'Research, chamber lines, contracts, variants, achievement grants, automation, offline agreement and two Core Rebuilds passed',
)
