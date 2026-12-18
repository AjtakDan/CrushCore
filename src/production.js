export const stages = [
  'Small Workshop',
  'Industrial Facility',
  'Heavy Industry',
  'Advanced Engineering',
  'Experimental Facility',
]
export const facility = (s) => [1, 5, 11, 18].filter((n) => s.found >= n).length
export const parts = [
  ['Larger Capacitor', 25000, 'Bank 2 charges'],
  ['Rapid Charging', 120000, 'Charge in 82s'],
  ['Improved Cooling', 900000, 'Recover 5s after use'],
  ['Extended Overdrive', 4e6, '+2s duration'],
  ['Power Amplifier', 35e6, 'Boost to ×2.7'],
  ['Automatic Activation', 180e6, 'Trigger when full'],
]
export const variants = [
  ['Polished', '+40% value', 1, 1.4, 1.4],
  ['Overheated', '−25% resistance', 4 / 3, 1, 1],
  ['Frozen', '+30% damage', 1.3, 1, 1],
  ['Prismatic', '+75% salvage', 1, 1, 1.75],
  ['Golden', 'Double break reward', 1, 1, 2],
  ['Unstable', '+50% damage', 1.5, 1, 1],
  ['Magnetic', '+60% recovery', 1, 1, 1.6],
  ['Hollow', '−40% resistance', 5 / 3, 1, 1],
  ['Prismatic Frozen', '+30% damage · +75% salvage', 1.3, 1, 1.75],
]
export function extension() {
  return {
    drive: { charge: 0, left: 0, uses: 0, seconds: 0, parts: parts.map(() => false) },
    rare: { type: -1, left: 68, seed: 197, counts: variants.map(() => 0), log: [] },
    history: [],
    sampleTime: 0,
    sampleCash: 0,
  }
}
export const duration = (s) => (s.drive.parts[3] ? 14 : 12) + (s.tech?.[24] ? 2 : 0)
export const boost = (s) =>
  s.drive.left > 0 ? ((s.drive.parts[4] ? 270 : 250) + (s.tech?.[22] ? 15 : 0)) / 100 : 1
export const ready = (s) => s.levels[0] >= 10
export function record(s, dt) {
  s.sampleTime += dt
  if (s.sampleTime >= 5 - 1e-8) {
    s.history.push(s.sampleCash / s.sampleTime)
    if (s.history.length > 360) s.history.shift()
    s.sampleTime = s.sampleCash = 0
  }
}
export function advance(game, dt, silent) {
  const s = game.s,
    d = s.drive,
    r = s.rare,
    e = s.special,
    tech = s.tech
  while (dt > 1e-9) {
    if (ready(s) && (d.parts[5] || tech[27]) && !d.left && d.charge >= 90) game.activate(silent)
    const speed =
        (d.parts[1] ? 90 / 82 : 1) *
        (1 + 0.08 * tech[21] + (s.chamber === 2 ? 0.06 * tech[25] : 0) + 0.04 * s.perks[4]),
      period = tech[19] ? 5 : 10,
      eligible = e.left > 0 || game.p.rating >= 2e8,
      active = d.left > 0,
      run = game.p.total > 0
    const step = Math.min(
      dt,
      run ? r.left : Infinity,
      run && eligible ? e.left || e.next : Infinity,
      Math.max(0, period - s.working),
      active ? d.left : ready(s) && d.charge < 90 ? (90 - d.charge) / speed : Infinity,
      silent ? Infinity : 5 - s.sampleTime,
    )
    game.clock = Math.min(9e15, Math.max(game.clock, s.stamp) + step * 1000)
    s.elapsed += step
    game.produce(step * boost(s), silent)
    s.working += step
    if (!silent) record(s, step)
    if (active) {
      d.seconds += step
      d.left = Math.max(0, d.left - step)
      if (d.left < 1e-8) {
        d.left = 0
        d.charge = Math.min(d.parts[0] ? 180 : 90, d.charge + (d.parts[2] ? 5 : 0) + (tech[23] ? 5 : 0))
        if (!silent) game.emit('vent')
      }
    } else if (ready(s)) {
      d.charge = Math.min(d.parts[0] ? 180 : 90, d.charge + step * speed)
      if (Math.abs(d.charge - 90) < 1e-7) d.charge = 90
    }
    if (run) {
      s.researchTime += step * (1 + 0.1 * s.perks[5])
      if (s.researchTime >= 240 - 1e-8) {
        s.rp++
        s.researchTime = Math.max(0, s.researchTime - 240)
      }
      r.left -= step
      if (r.left < 1e-8) {
        r.seed = (Math.imul(r.seed, 1664525) + 1013904223) >>> 0
        if (r.type < 0) {
          r.type = [0, 0, 0, 1, 1, 2, 2, 3, 4, 5][Math.floor((r.seed / 4294967296) * 10)]
          if (s.found >= 8 && (r.seed >>> 3) % 6 === 0) r.type = 6 + ((r.seed >>> 10) % 2)
          if (s.found >= 15 && r.seed % 137 === 0) r.type = 8
          r.left = 7
          r.counts[r.type]++
          s.records[s.material].variants[r.type]++
          r.log.unshift([r.type, s.material])
          r.log.length = Math.min(8, r.log.length)
          if (!silent) game.emit('rare', r.type)
        } else {
          r.type = -1
          r.left = (105 + (r.seed % 100)) * (tech[13] ? 0.75 : 1)
        }
      }
      if (eligible) {
        const timer = e.left ? 'left' : 'next'
        e[timer] -= step
        if (e[timer] < 1e-8) game.encounter(silent)
      }
    }
    if (s.working >= period - 1e-8) {
      s.working = 0
      game.dispatch(silent)
    }
    dt -= step
  }
}
