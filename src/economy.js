import { extension, boost, ready, advance, variants, duration, parts } from './production.js'
import {
  initProgress,
  research,
  checkAchievements,
  chambers,
  perks,
  shards,
  lastMaterial,
} from './progress.js'
import Decimal from 'break_infinity.js'
import { machines, upgrades, balance as b, steps, cap, settings } from './config.js'
import { materials } from './materials.js'
const ordinary = ['', '', 1, 1, 1]
export const fresh = () =>
  initProgress({
    ...extension(),
    stamp: Date.now(),
    cash: 0,
    levels: machines.map((_, i) => +!i),
    mods: upgrades.map(() => 0),
    phase: machines.map((_, i) => (i * 0.071) % 1),
    critMeter: machines.map((_, i) => (0.39 + i * 0.31) % 1),
    material: 0,
    found: 0,
    auto: true,
    damage: 0,
    stats: {
      earned: 0,
      damage: 0,
      broken: 0,
      strikes: 0,
      manual: 0,
      crit: 0,
      purchased: 0,
      peak: 0,
      income: 0,
      seconds: 0,
      record: 0,
    },
    collection: materials.map(() => 0),
    settings: { ...settings },
  })
export function format(n) {
  if (!isFinite(n)) return '—'
  if (n >= 1e15) return n.toExponential(2).replace('+', '')
  if (n < 1000) return n < 10 && n % 1 ? Number(n.toFixed(2)).toString() : Math.round(n) + ''
  const k = Math.min(4, Math.floor(Math.log10(n) / 3))
  return Number((n / 1000 ** k).toPrecision(3)) + ['', 'K', 'M', 'B', 'T'][k]
}
export const stage = (l) => steps.filter((n) => n <= l).length
export const level = (s, d) => (d.upgrade ? s.mods : s.levels)[d.i]
export function price(d, l, n = 1) {
  const sum = (base, r, start, count) => {
    const x = base * r ** start,
      split = Math.max(0, Math.min(count, Math.ceil(Math.log(1e7 / x) / Math.log(r))))
    const y = x * r ** split,
      ratio = r ** b.stretch
    return (
      (x * (r ** split - 1)) / (r - 1) +
      (1e7 * (y / 1e7) ** b.stretch * (ratio ** (count - split) - 1)) / (ratio - 1)
    )
  }
  if (d.upgrade) return sum(d.cost, b.upgrade, l, n)
  if (d.i) return sum(d.cost, b.growth, l, n)
  const early = Math.min(n, Math.max(0, 10 - l))
  return (
    sum(d.cost, b.first, l - 1, early) +
    sum(d.cost * b.first ** 9, b.growth, Math.max(0, l - 10), n - early)
  )
}
export function quote(s, d, qty) {
  const l = level(s, d),
    limit = (d.max || cap) - l
  let n = Math.min(qty, limit)
  if (qty === Infinity) {
    let a = 0,
      z = limit
    while (a < z) {
      const m = Math.ceil((a + z) / 2)
      if (Number(price(d, l, m).toPrecision(14)) <= s.cash) a = m
      else z = m - 1
    }
    n = Math.min(limit, a || 1)
  }
  const cost = Number(price(d, l, n).toPrecision(14))
  return { n, l, cost, ok: n > 0 && cost <= s.cash }
}
function linePower(s, material, chamber) {
  const m = materials[material],
    t = s.tech,
    impact = 1 + 0.02 * t[3] * [0, 1, 2, 6, 13].filter((i) => s.levels[i]).length,
    active = chambers[chamber],
    L = s.levels,
    u = s.mods,
    has = (i) => +(L[i] > 0),
    on = L[0] >= b.auto
  const mult = (i) => upgrades[i].value ** u[i],
    add = (i) => upgrades[i].value * u[i]
  const speed = mult(1) * mult(16) * (1 + 0.15 * has(10)),
    rate = speed * mult(7) * mult(32) * (t[6] && L.filter(Boolean).length >= 6 ? 1.1 : 1)
  const chance = 0.04 + add(4) + add(26) + 0.03 * has(4) + 0.04 * t[5],
    crit = 2 + add(5) + add(28) + 0.5 * has(6) + (t[26] && s.drive.parts.every(Boolean) ? 0.8 : 0),
    ev = 1 + chance * (crit - 1)
  const global =
    (1 + 0.1 * Math.min(s.rebuilds, 10) + 0.1 * s.perks[1]) *
    impact *
    mult(35) *
    (1 + add(8) * L.filter(Boolean).length) *
    (1 + add(20) * L.filter((l) => l >= 10).length) *
    (1 + add(37) * L.filter((l) => l >= 200).length)
  const resistance =
    (((m.metal ? mult(14) * (1 + 0.35 * has(8)) : m.brittle ? mult(13) * (1 + 0.4 * has(9)) : mult(22)) *
      (material >= 19 ? mult(33) : 1)) /
      m.hard) *
    (1 + (active.accepts(m) ? active.bonus : 0)) *
    (1 +
      (m.kind === 'stone' ? 0.12 * t[8] : m.kind === 'hot' ? 0.1 * t[9] : 0) +
      (m.inner || m.shape === 'Layers' ? 0.22 * t[11] : 0) +
      (m.brittle ? 0.16 * has(14) : 0))
  const factors = [
    mult(0) * mult(6) * (1 + 0.2 * has(1)),
    mult(6),
    mult(9),
    mult(12) * mult(17) * (1 + 0.4 * has(7)),
    mult(12) * mult(21) * (1 + 0.3 * has(3)) * (1 + 0.4 * has(7)),
    mult(17),
    mult(9) * mult(21),
    mult(24),
    mult(25) * mult(31),
    mult(25) * mult(29),
    mult(24) * mult(29),
    mult(31) * mult(34),
    mult(12) * mult(17),
    mult(6) * mult(21),
    mult(25) * mult(31),
    mult(24) * mult(25),
    mult(17) * mult(31),
    mult(31) * mult(34),
  ]
  const focus = [
    0.15 * t[0],
    0.15 * t[0],
    0.25 * t[1],
    0.18 * t[2],
    0.18 * t[2],
    0.2 * t[4],
    0.25 * t[1],
    0.18 * t[35],
    0.18 * t[36],
    0.18 * t[36],
    0.18 * t[35],
    0.22 * t[40],
    0.2 * t[4],
    0.24 * t[37],
    0.24 * t[37],
    0.18 * t[38],
    0.18 * t[38],
    0.22 * t[40],
  ]
  const raw = L.map((l, i) =>
    !l
      ? 0
      : machines[i].base *
        factors[i] *
        (1 + focus[i]) *
        global *
        (i >= 7 ? mult(23) : 1) *
        b.step ** stage(l) *
        (i
          ? b.power ** (l - 1) * (1 + 0.22 * Math.log(l))
          : (1 + 0.38 * (Math.min(10, l) - 1)) * b.power ** Math.max(0, l - 10)),
  )
  const hz = machines.map((d, i) => (!L[i] || (!i && !on) ? 0 : d.hz * rate * (1 + 0.015 * L[i])))
  const hit = raw.map((v, i) => (v * resistance) / (i ? machines[i].hz : 1))
  // Stock affinities change damage, never the commissioning rating. Switching
  // a chamber therefore cannot unlock a facility early or lose a power gate.
  if (m.kind === 'stone') hit[12] *= 2
  if (m.metal) hit[15] *= 3
  if (m.inner || ['Case', 'Layers'].includes(m.shape)) hit[16] *= 2
  const dps = hit.map((v, i) => v * hz[i] * ev),
    total = dps.reduce((a, x) => a + x, 0)
  const manual = hit[0] + total * add(15),
    interval = Math.max(0.12, 0.46 / speed)
  const rating =
    global * (on ? 0 : 2 * (1 + 0.38 * (L[0] - 1))) +
    raw.reduce((a, x, i) => a + (hz[i] ? (x * hz[i]) / (i ? machines[i].hz : 1) : 0), 0) * ev
  const value =
    m.value *
    mult(36) *
    (m.metal ? mult(27) : 1) *
    (1 +
      0.08 * s.perks[2] +
      (['crystal', 'glass'].includes(m.kind) ? 0.18 * t[10] : 0) +
      (m.kind === 'field' ? 0.15 * t[39] : 0))

  const pay = value * mult(2) * mult(18) * (material >= 19 ? 1 + 0.18 * has(17) : 1),
    bonus =
      value *
      m.hp *
      0.65 *
      mult(3) *
      mult(10) *
      mult(19) *
      mult(30) *
      (1 + 0.12 * has(2)) *
      (1 + 0.18 * has(5)) *
      (1 + has(11)) *
      (1 +
        (m.brittle ? 0.12 * has(13) : 0) +
        (m.inner ? 0.12 : 0) +
        0.1 * t[28] +
        (m.kind === 'stone' ? 0.22 * t[29] : m.metal ? 0.16 * t[30] : 0) +
        0.1 * t[34] * Math.floor(L.filter((l) => l >= 10).length / 5))
  const per = pay + bonus / m.hp
  return {
    total,
    manual,
    interval,
    dps,
    hit,
    hz,
    bonus,
    pay,
    chance,
    crit,
    rating,
    income: total * per,
    projected: (total + (manual * ev) / interval) * per,
    offline: 3600 * (2 + u[11] + 4 * t[33] + 2 * s.perks[3]),
  }
}
// Unattended chambers process their highest eligible specialist stock on a
// smaller dedicated line. Foreground stock is always controlled by the player.
// Keeping the passive line's fraction allows partial cycles to survive saves.
export function power(s, material = s.material) {
  const active = s.chamber
  const p = linePower(s, material, active)
  const m = materials[material]
  let limit = s.found
  while (limit && materials[limit].gate > p.rating) --limit
  if (m.special) {
    // Match incoming armor thickness to the factory rather than letting an
    // old contract trivialize late production. A normal line takes ~4s to break it.
    const ref = linePower(s, s.special.stock, active)
    const scale = p.total ? m.hp / (4 * p.total) : 1
    for (const list of [p.dps, p.hit]) for (let i = 0; i < list.length; i++) list[i] *= scale
    p.total *= scale
    p.manual *= scale
    p.pay = (ref.income * 1.25) / Math.max(1, p.total)
    p.bonus = ref.income * (7 + 1.4 * s.tech[31])
    p.income = p.total * (p.pay + p.bonus / m.hp)
    p.projected = p.income * (1 + p.manual / Math.max(1, p.total * p.interval))
  }
  const foreground = p.income
  p.stock = []
  p.background = []
  p.lines = []
  for (let i = 0; i < s.open; i++) {
    if (i === active) {
      p.background.push(foreground)
      p.stock.push(material)
      continue
    }
    let stock = limit
    while (stock > 0 && !chambers[i].accepts(materials[stock])) --stock
    const base = linePower(s, stock, i)
    const share = 0.06 * (1 + 0.4 * s.tech[20])
    p.lines.push({ i, stock, dps: base.total * share, pay: base.pay, bonus: base.bonus })
    p.stock.push(stock)
    p.background.push(base.income * share)
    p.income += base.income * share
    p.projected += base.income * share
  }
  p.limit = limit
  return p
}
export function preview(s, d, n) {
  const array = d.upgrade ? s.mods : s.levels
  array[d.i] += n
  const p = power(s)
  array[d.i] -= n
  return p
}
export function choose(s, limit = s.found) {
  let best = 0,
    score = 0
  if (s.tech[18] && s.rules.strategy === 'discovery')
    for (let i = 0; i <= limit; i++) if (!s.collection[i]) return i
  for (let i = 0; i <= limit; i++) {
    if (!chambers[s.chamber].accepts(materials[i])) continue
    const p = linePower(s, i, s.chamber)
    const r = p.income || p.projected
    if (r > score) {
      best = i
      score = r
    }
  }
  return best
}
export class Game {
  constructor(s = fresh(), emit = () => {}) {
    this.s = s
    this.emit = emit
    this.earned = 0
    this.clock = s.stamp
    this.combo = this.cool = this.idle = 0
    this.refresh()
  }
  refresh(silent = false) {
    const s = this.s,
      previous = s.found
    const { rating } = linePower(s, s.material, s.chamber)
    s.runPeak = Math.max(s.runPeak, rating)
    while (s.found < lastMaterial && rating >= materials[s.found + 1].gate) s.found++
    while (s.open < chambers.length && rating >= chambers[s.open].gate) {
      s.rp += 5
      s.open++
      if (!silent) this.emit('facility', chambers[s.open - 1])
    }
    if (previous < s.found) {
      for (let i = previous + 1; i <= s.found; i++) s.records[i].date ||= Math.round(this.clock)
      s.rp += (s.found - previous) * (1 + s.tech[7])
      if (!silent) this.emit('discovery', materials[s.found])
    }
    this.p = power(s)
    if (s.auto && !s.special.left) this.select(choose(s, this.p.limit), true, silent)
    this.peaks()
    this.orders = null
  }
  peaks() {
    const { s, p } = this
    s.stats.peak = Math.max(s.stats.peak, p.total)
    s.stats.income = Math.max(s.stats.income, p.income)
  }
  select(i, auto = false, silent = false) {
    const s = this.s
    if (i < 0 || !Number.isInteger(i) || i > (s.rebuilds ? this.p.limit : s.found) || s.special.left)
      return false
    s.auto = auto
    if (s.material !== i) {
      s.material = i
      s.damage = s.elapsed = 0
      if (!silent) this.emit('material', materials[i])
    }
    this.p = power(s)
    this.peaks()
    this.orders = null
    return true
  }
  switchChamber(i) {
    const s = this.s
    if (!Number.isInteger(i) || i < 0 || i >= s.open || i === s.chamber || s.special.left) return false
    s.chamber = i
    this.refresh()
    this.emit('chamber', chambers[i])
    return true
  }
  research(i) {
    const s = this.s,
      node = research[i]
    if (!node || s.tech[i] || s.rp < node.cost || !node.requires.every((k) => s.tech[k])) return false
    s.rp -= node.cost
    s.tech[i] = true
    this.refresh()
    this.emit('research', node)
    return true
  }
  perk(i) {
    const s = this.s,
      node = perks[i]
    if (!node || s.perks[i] >= node.max || s.shards < node.cost) return false
    s.shards -= node.cost
    s.perks[i]++
    this.refresh()
    this.emit('perk', node)
    return true
  }
  // The UI performs explicit consent and a verified independent backup first.
  rebuild() {
    const s = this.s,
      gain = shards(s)
    if (!gain || s.special.left) return false
    checkAchievements(this, true)
    const clean = fresh()
    for (const k of [
      'levels',
      'mods',
      'phase',
      'critMeter',
      'material',
      'damage',
      'elapsed',
      'working',
      'runPeak',
      'history',
      'sampleCash',
      'sampleTime',
      'chamber',
      'contracts',
      'carried',
    ])
      s[k] = clean[k]
    s.shards += gain
    s.rebuilds++
    s.levels[0] = s.perks[6] ? 10 : 1
    s.cash = s.perks[0] * 250
    s.drive.charge = s.drive.left = 0
    s.special.stock = s.special.held = s.special.age = 0
    s.rare.type = -1
    s.rare.left = 68
    this.combo = this.cool = this.idle = 0
    this.refresh()
    this.emit('rebuild', gain)
    return true
  }
  buy(d, qty = 1, auto = false, silent = false) {
    const q = quote(this.s, d, qty)
    if (!q.ok || !Number.isInteger(q.n)) return false
    const s = this.s
    s.cash = Math.max(0, new Decimal(s.cash).sub(q.cost).toNumber())
    ;(d.upgrade ? s.mods : s.levels)[d.i] += q.n
    if (!d.upgrade) s.stats.purchased += q.n
    if (!silent && !auto) this.emit('purchase', { d, ...q })
    this.refresh(silent)
    return true
  }
  activate(silent = false) {
    const s = this.s,
      d = s.drive
    if (!ready(s) || d.left || d.charge < 90) return false
    d.charge -= 90
    d.left = duration(s)
    d.uses++
    if (!silent) this.emit('ignite')
    return true
  }
  fit(i, silent = false) {
    const s = this.s
    if (!ready(s) || !parts[i] || s.drive.parts[i] || s.cash < parts[i][1]) return false
    s.cash -= parts[i][1]
    s.drive.parts[i] = true
    if (s.tech[26]) this.refresh(silent)
    return true
  }
  // Sorted by measured incremental income, never by sticker price. Quotes are
  // reused between dispatches until a purchase or material change invalidates them.
  automate(silent) {
    const s = this.s,
      t = s.tech,
      r = s.rules
    const budget = s.cash * (1 - (t[17] ? r.reserve : 0.1))
    if (t[18] && r.strategy === 'discovery' && s.auto && !s.special.left && s.collection[s.material]) {
      const want = choose(s, this.p.limit)
      if (want !== s.material) this.select(want, true, silent)
    }
    let label
    if (t[16] && r.parts && ready(s)) {
      const i = parts.findIndex((d, i) => !s.drive.parts[i] && d[1] < budget * 0.4)
      if (i >= 0 && this.fit(i, silent)) label = parts[i][0]
    }
    if (!label && ((t[14] && r.machines) || (t[15] && r.upgrades))) {
      if (!this.orders) {
        this.orders = []
        const old = this.p.income || this.p.projected
        for (const d of [...machines, ...upgrades]) {
          const q = quote(s, d, 1)
          if (!q.n) continue
          const p = preview(s, d, 1)
          const gain = (this.p.income ? p.income : p.projected) - old
          if (gain > 0)
            this.orders.push({
              d,
              cost: q.cost,
              score: gain / (q.cost + old * 0.2),
              newRig: !d.upgrade && !q.l,
            })
        }
      }
      let top = 0,
        best
      for (const order of this.orders) {
        const { d, cost, score, newRig } = order
        if (d.upgrade ? !(r.upgrades && t[15]) : !(r.machines && t[14])) continue
        const roi = score * (newRig && (!t[18] || r.strategy !== 'income') ? 2 : 1)
        if (cost <= budget && roi > top) {
          top = roi
          best = d
        }
      }
      if (best && this.buy(best, 1, true, silent)) label = best.name
    }
    if (label) {
      r.last = label
      r.count++
      if (!silent) this.emit('automation', label)
    }
  }
  encounter(silent) {
    const s = this.s,
      e = s.special
    if (materials[s.material].special) {
      e.left = 0
      e.next = (540 + (s.rare.seed % 241)) * (s.tech[41] ? 0.8 : 1)
      s.rp += 2 + s.tech[41]
      e.done++
      s.material = e.stock
      s.damage = e.held ?? 0
      s.elapsed = e.age ?? 0
      e.held = e.age = 0
    } else {
      const options = materials.filter((m) => m.special && m.gate <= this.p.rating)
      if (!options.length) {
        e.next = 60
        return
      }
      e.stock = s.material
      // Park the unfinished workpiece. A contract must never sacrifice
      // progress on the operator's selected stock.
      e.held = s.damage
      e.age = s.elapsed
      s.damage = s.elapsed = 0
      e.left = 15
      s.material = options[e.done % options.length].i
    }
    this.refresh(silent)
    if (!silent) this.emit('material', materials[s.material])
  }
  record(m, count, gain, bonus, seconds) {
    const s = this.s,
      r = s.records[m.i]
    if (!r.date && !s.collection[m.i]) r.date = Math.round(this.clock)
    this.earned += gain
    r.earned += gain
    if (count) {
      r.best = Math.max(r.best, bonus)
      if (seconds > 0 && (!r.fastest || r.fastest > seconds)) r.fastest = seconds
      s.stats.record = Math.max(s.stats.record, bonus)
      s.collection[m.i] += count
      s.stats.broken += count
    }
  }
  impact(i, n, manual = false, silent = false) {
    const s = this.s,
      p = this.p,
      stats = s.stats,
      m = materials[s.material]
    s.critMeter[i] += n * p.chance
    const critical = Math.floor(s.critMeter[i] + 1e-10)
    s.critMeter[i] = Math.max(0, s.critMeter[i] - critical)
    const [, , force, value, salvage] = variants[s.rare.type] || ordinary
    const thermal = s.tech[12] && (s.rare.type === 1 || s.rare.type === 2)
    const dmg =
      (thermal ? 1.18 : 1) *
      force *
      (manual ? p.manual * boost(s) : p.hit[i]) *
      (n + critical * (p.crit - 1))
    const count = Math.floor((s.damage + dmg) / m.hp)
    s.damage = (s.damage + dmg) % m.hp
    const bonus = p.bonus * salvage * (s.tech[32] && s.rare.type >= 0 ? 1.14 : 1)
    const gain = dmg * p.pay * value + count * bonus
    if (!silent) s.sampleCash += gain
    const activeIncome = p.total * (thermal ? 1.18 : 1) * force * (p.pay * value + bonus / m.hp)
    stats.income = Math.max(
      stats.income,
      boost(s) * (activeIncome + Math.max(0, p.income - p.background[s.chamber])),
    )
    s.cash += gain
    stats.earned += gain
    stats.damage += dmg
    stats.strikes += n
    stats.crit += critical
    if (count && s.rare.type >= 0) {
      const r = s.rare
      r.best[r.type] = Math.max(r.best[r.type], bonus)
      r.broken[r.type] += count
    }
    this.record(m, count, gain, bonus, count ? s.elapsed / count : 0)
    if (count) s.elapsed = 0
    if (manual) stats.manual++
    if (!silent) {
      this.idle = 0
      this.combo = Math.min(999, this.combo + n)
      this.emit('hit', { i, dmg, critical, count, gain, manual })
    }
  }
  strike() {
    if (this.cool > 0) return false
    this.cool = this.p.interval
    this.impact(0, 1, true)
    return true
  }
  tick(dt, silent = false) {
    if (!(dt > 0 && Number.isFinite(dt))) return
    this.cool -= dt
    this.idle += dt
    if (this.idle > 1.8) this.combo = 0
    const s = this.s
    if (!silent) s.stats.seconds += dt
    advance(this, dt, silent)
  }
  produce(dt, silent) {
    const s = this.s
    for (let i = 0; i < machines.length; i++) {
      if (!this.p.hz[i]) continue
      s.phase[i] += this.p.hz[i] * dt
      const n = Math.floor(s.phase[i] + 1e-9)
      if (n) {
        s.phase[i] = Math.max(0, s.phase[i] - n)
        this.impact(i, n, false, silent)
      }
    }
    for (const { i, stock, dps, pay, bonus } of this.p.lines) {
      if (!dps) continue
      const m = materials[stock]
      if (s.carried[i] !== stock) {
        s.carried[i] = stock
        s.contracts[i] = 0
      }
      const units = s.contracts[i] + (dt * dps) / m.hp
      const n = Math.floor(units)
      s.contracts[i] = units - n
      const gain = dt * dps * pay + n * bonus
      s.cash += gain
      s.stats.earned += gain
      s.stats.damage += dt * dps
      if (!silent) s.sampleCash += gain
      this.record(m, n, gain, bonus, m.hp / (dps * boost(s)))
    }
  }
  dispatch(silent) {
    this.automate(silent)
    checkAchievements(this, silent)
  }
}
