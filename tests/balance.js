import assert from 'node:assert/strict'
import { balance, machines, upgrades } from '../src/config.js'
import { Game, preview, quote, format } from '../src/economy.js'
import { research, shards, perks } from '../src/progress.js'
import { parts } from '../src/production.js'
import { validate, resume } from '../src/save.js'
if (process.argv[2]) balance.stretch = Number(process.argv[2])
const items = [...machines, ...upgrades]
const hr = (t) => Math.round(t / 36) / 100
const pct = (n) => +(n * 100).toPrecision(3)
const names = {
  active: 'ROI + research',
  original: 'Original ROI, no research',
  passive: 'No orders after 60 min',
  auto: 'Automatic orders',
  conservative: '60% reserve + Core Rebuild',
}
// Same marginal-return policy and cadence as the v2 simulator.
function purchase(game) {
  const { s, p } = game
  const inc = p.income || p.projected
  let best,
    high = 0
  for (const d of items) {
    const q = quote(s, d, 1)
    if (!q.n) continue
    const a = preview(s, d, 1)
    const gain = (p.income ? a.income : a.projected) - inc
    const score =
      ((gain / (q.cost + inc * 0.2)) * (q.l === 0 && !d.upgrade ? 2 : 1)) /
      (q.ok ? 1 : 3 + q.cost / inc / 45)
    if (score > high) {
      high = score
      best = d
    }
  }
  return !!best && game.buy(best)
}
function run(mode, seed, hours) {
  const game = new Game(),
    s = game.s
  s.rare.seed = seed
  const discoveries = { 0: 0 },
    installed = { 0: 0 },
    facilities = { 0: 0 },
    studies = {},
    earnings = {}
  let originalFinalSeconds = 0,
    now = 0,
    next = 0,
    auto = null,
    last = 0,
    maxGap = 0,
    count = 0,
    prestige,
    recovery,
    restart
  const rules = ['auto', 'conservative'].includes(mode)
  const target = hours * 3600
  const order = [14, 15, 16, 17, 18, 19, 20, ...research.map((x) => x.i).filter((i) => i < 14 || i > 20)]
  while (now < target) {
    const manual = s.levels[0] < 10,
      dt = manual ? game.p.interval : 5
    const scripted = !rules || manual || !s.tech[15]
    const unattended = mode === 'passive' && now >= 3600
    const paid = s.rules.count
    game.tick(dt)
    now += dt
    if (manual) game.strike()
    if (!manual && !unattended && scripted) {
      for (let j = 0; j < 6; j++) if (s.cash >= parts[j][1] * 4) game.fit(j)
      game.activate()
    }
    if (now < next) continue
    next = now + 3
    if (mode !== 'original' && !unattended) {
      const i = order.find(
        (i) => !s.tech[i] && research[i].cost <= s.rp && research[i].requires.every((j) => s.tech[j]),
      )
      if (i !== undefined && game.research(i)) studies[s.tech.filter(Boolean).length] = hr(now)
      if (rules)
        Object.assign(s.rules, {
          machines: true,
          upgrades: true,
          parts: true,
          reserve: mode === 'conservative' ? 0.6 : 0.1,
        })
    }
    if ((scripted && !unattended && purchase(game)) || paid !== s.rules.count) {
      if (s.levels[0] >= 10 && !auto) auto = Math.round(now)
      maxGap = Math.max(maxGap, now - last)
      last = now
      count++
    }
    if (prestige === undefined && shards(s)) prestige = hr(now)
    if (mode === 'conservative' && !restart && shards(s) && !s.special.left) {
      restart = { time: now, power: s.runPeak }
      assert(game.rebuild())
      for (const i of [1, 2, 0]) if (s.shards >= perks[i].cost) assert(game.perk(i))
    }
    if (restart && !recovery && s.runPeak >= restart.power) recovery = hr(now - restart.time)
    if (!originalFinalSeconds && s.found >= 24) originalFinalSeconds = Math.round(now)
    for (let i = 1; i <= s.found; i++) discoveries[i] ??= hr(now)
    for (let i = 1; i < s.open; i++) facilities[i] ??= hr(now)
    s.levels.forEach((v, i) => {
      if (v) installed[i] ??= hr(now)
    })
    for (const hour of [1, 5, 10, 20, 60, 100, 150])
      if (now >= 3600 * hour) earnings[hour] ??= format(game.p.income)
    if (mode === 'active' && s.found === 39 && s.levels[17]) break
  }
  validate(s)
  if (mode === 'original') assert(s.found >= 24)
  if (rules) {
    assert(Object.keys(discoveries).length === 40 && Object.keys(installed).length === 18)
    assert(s.open === 5 && s.tech.every(Boolean) && prestige && s.special.done > 0)
    if (mode === 'conservative') assert(recovery && s.rebuilds === 1)
  }
  assert(auto && s.cash >= 0 && Number.isFinite(game.p.total))
  const live = new Game(structuredClone(s)),
    idle = new Game(structuredClone(s))
  const pause = Math.min(43200, game.p.offline)
  for (let t = 0; t < pause; t++) live.tick(1)
  const summary = resume(idle, idle.s.stamp + pause * 1000)
  const error = Math.abs(live.s.stats.earned - idle.s.stats.earned) / live.s.stats.earned
  assert(error < 1e-8, 'offline discrepancy ' + error)
  console.log(
    JSON.stringify({
      policy: names[mode],
      seed,
      power: game.p.rating,
      originalFinalSeconds,
      hours: hr(now),
      autoSeconds: auto,
      materialsHours: Object.values(discoveries),
      machinesHours: Object.values(installed),
      chambersHours: Object.values(facilities),
      milestonesHours: [1, 7, 21, 42].map((i) => studies[i]),
      eligibleHours: prestige,
      recoveryHours: recovery,
      maxPurchaseGapSeconds: Math.round(maxGap),
      orders: count,
      incomeByHour: earnings,
      machineSharePct: game.p.dps.map((d) => pct(d / game.p.total)),
      variants: s.rare.counts,
      contracts: s.special.done,
      driveCycles: s.drive.uses,
      offlineHours: hr(summary.seconds),
      relativeOfflineError: error,
      levels: s.levels,
    }),
  )
}
run('original', 197, 10)
run('active', 809, 32)
run('auto', 137, 150)
run('auto', 1099, 150)
run('conservative', 421, 150)
run('passive', 267, 20)
