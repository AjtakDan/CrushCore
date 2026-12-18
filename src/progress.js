import { machines } from './config.js'
import { materials } from './materials.js'
import { variants } from './production.js'

export const lastMaterial = materials.findIndex((m) => m.special) - 1
export const chambers = [
  ['The Workshop', 0, 'General assembly · accepts all stock', () => true],
  ['Heavy Foundry', 2.8e15, '+18% damage to conductive stock', (m) => m.metal],
  ['Cryogenic Facility', 6e17, '+20% damage to brittle stock', (m) => m.brittle],
  [
    'Advanced Engineering Lab',
    9e19,
    '+24% damage to layered or crystal stock',
    (m) => m.inner || m.kind === 'crystal' || m.shape === 'Layers',
  ],
  [
    'Singularity Facility',
    5e26,
    '+28% damage to hot or field stock',
    (m) => ['field', 'hot'].includes(m.kind),
  ],
].map(([name, gate, info, accepts], i) => ({
  i,
  name,
  gate,
  info,
  accepts,
  bonus: [0, 0.18, 0.2, 0.24, 0.28][i],
}))

// Each branch forks into paired alternatives. Reunite both lines to reach its capstone.
const branches = [
  [
    'Mechanical Engineering',
    ['Counterweights', '+15% hammer and twin force'],
    ['Pressure seal', '+25% press and pile driver force'],
    ['Carbide tips', '+18% saw and drill force'],
    ['Shared flywheel', '+2% force per installed impact rig, up to 10%'],
    ['Hard facing', '+20% shredder and grinder force'],
    ['Closed-loop timing', '+4 percentage points critical chance'],
    ['Servo governor', '+10% automatic speed once six rigs run'],
  ],
  [
    'Material Science',
    ['Assay station', '+1 RP on future material unlocks'],
    ['Acoustic mapping', '+12% damage to stone'],
    ['Heat analysis', '+10% damage to hot stock'],
    ['Refraction', '+18% crystal and glass rewards'],
    ['Seam detection', '+22% damage to layered targets'],
    ['Thermal shock', '+18% damage during Frozen and Overheated runs'],
    ['Rare sampling', 'Shorten the gap between rare runs by 25%'],
  ],
  [
    'Automation',
    ['Machine orders', 'Automatically buy profitable machine levels'],
    ['Upgrade orders', 'Automatically fit productive upgrades'],
    ['Power orders', 'Automatically purchase Overdrive parts'],
    ['Cash buffer', 'Choose spending reserve instead of default 10%'],
    ['Dispatch policy', 'Choose best income or prioritize missing samples'],
    ['Quick dispatch', 'Check orders every 5s instead of 10s'],
    ['Remote control', '+40% output at unattended chambers'],
  ],
  [
    'Energy Systems',
    ['Rapid induction', '+8% charge speed'],
    ['Discharge control', '+0.15× active Overdrive multiplier'],
    ['Energy recovery', 'Refund 5 charge on cooldown'],
    ['Extended capacity', 'Overdrive lasts 2s longer'],
    ['Open cooling', '+6% charge speed in the Cryogenic Facility'],
    ['Critical compression', '+0.8× critical power with all six drive parts'],
    ['Synchronization', 'Auto-activate Overdrive without the equipment kit'],
  ],
  [
    'Recycling',
    ['Weigh station', '+10% break rewards'],
    ['Dust extraction', '+22% stone break rewards'],
    ['Magnetic separator', '+16% metal break rewards'],
    ['Second pass', '+20% break rewards for industrial contracts'],
    ['Rare recovery', '+14% rare break rewards'],
    ['Shift buffer', 'Extend offline storage by four hours'],
    ['Micro-sorting', '+10% break rewards per five reinforced machines'],
  ],
  [
    'Experimental Engineering',
    ['Beam focus', '+18% plasma and particle force'],
    ['Harmonic tuning', '+18% magnetic and sonic force'],
    ['Cryo control', '+24% injector and pulverizer force'],
    ['Phase coils', '+18% cannon and shear force'],
    ['Dense packing', '+15% field rewards'],
    ['Gravity well', '+22% compressor and singularity crusher force'],
    ['Matter recovery', 'Contracts arrive 20% sooner and yield 1 extra RP'],
  ],
]
export const research = branches.flatMap(([branch, ...nodes], b) =>
  nodes.map(([name, info], j) => ({
    i: 7 * b + j,
    name,
    info,
    branch,
    cost: [3, 7, 9, 16, 24, 38, 64][j] + b,
    requires: [[], [0], [0], [1], [2], [3, 4], [5]][j].map((k) => 7 * b + k),
  })),
)
export const rebuildGate = 8e21
export const shards = (s) =>
  s.runPeak < rebuildGate ? 0 : 4 + Math.floor(3 * Math.log10(s.runPeak / rebuildGate))
export const perks = [
  ['Working capital', 'Start with $250 more per rank', 1, 6],
  ['Tool steel', '+10% machine force per rank', 2, 8],
  ['Mint', '+8% material rewards per rank', 2, 8],
  ['Night shift', '+2h offline storage per rank', 1, 6],
  ['Transformer', '+4% charge speed per rank', 1, 5],
  ['Laboratory', '+10% production RP rate per rank', 1, 5],
  ['Commissioning', 'Start at hammer Lv 10 on future rebuilds', 3, 1],
].map(([name, info, cost, max], i) => ({ i, name, info, cost, max }))

export const achievements = []
const mark = (category, name, info, goal, current, rp = 1, hidden = false) => {
  achievements.push({
    i: achievements.length,
    category,
    name,
    info,
    goal,
    current,
    rp,
    reward: '+' + rp + ' RP',
    hidden,
  })
}
for (const m of machines) {
  mark(
    'Machinery',
    m.name,
    m.i ? 'Commission this machine' : 'Engage automatic drive',
    m.i ? 1 : 10,
    (s) => s.levels[m.i],
  )
  mark('Mastery', m.name + ' · Industrial', 'Reach level 100', 100, (s) => s.levels[m.i], 2)
}
for (const m of materials)
  mark(
    m.special ? 'Contracts' : 'Materials',
    m.title,
    'Complete the first destruction',
    1,
    (s) => s.collection[m.i],
    m.special ? 4 : 1,
  )
for (const [i, [name]] of variants.entries())
  mark('Variants', name, 'Discover this production run', 1, (s) => s.rare.counts[i], 2, i >= 6)
for (const [category, info, targets, current] of [
  ['Production', 'Crush objects', [10, 1000, 1e5, 1e7], (s) => s.stats.broken],
  ['Overdrive', 'Activate Overdrive', [1, 25, 100, 1000], (s) => s.drive.uses],
  ['Recycling', 'Recover Copper Blocks', [100, 1000], (s) => s.collection[3]],
  ['Research', 'Complete research nodes', [1, 7, 21, 42], (s) => s.tech.filter(Boolean).length],
  ['Chambers', 'Unlock facilities', [2, 3, 4, 5], (s) => s.open],
  ['Core Rebuild', 'Complete rebuilds', [1, 3, 10], (s) => s.rebuilds],
  ['Earnings', 'Earn lifetime dollars', [1e6, 1e12, 1e21, 1e30], (s) => s.stats.earned],
  [
    'Collection',
    'Destroy all different targets',
    [materials.length],
    (s) => s.collection.filter(Boolean).length,
  ],
])
  for (const [i, goal] of targets.entries())
    mark(category, category + ' · ' + (i + 1), info, goal, current, i + 1)
mark('Hidden', 'Starlight', 'Discover a Prismatic Diamond', 1, (s) => s.records[15].variants[3], 5, true)

export function checkAchievements(game, silent) {
  const s = game.s
  let first,
    total = 0
  for (const a of achievements)
    if (!s.achievements[a.i] && a.current(s) >= a.goal) {
      s.achievements[a.i] = true
      s.rp += a.rp
      first ??= a
      total++
    }
  // Existing saves can earn dozens on their first tick. Show one toast.
  if (!silent && first)
    game.emit(
      'achievement',
      total === 1 ? first : { ...first, name: first.name + ' + ' + (total - 1) + ' more' },
    )
}
const fill = (n, v = 0) => Array(n).fill(v)
const record = () => ({ earned: 0, best: 0, fastest: 0, date: 0, variants: fill(variants.length) })
// Stable, append-only identifiers. Called exclusively for a new game or a
// validated older version. A malformed current save must not get fresh data.
export function initProgress(s) {
  const extra = machines.length - s.levels.length
  s.levels.push(...fill(extra))
  s.phase.push(...fill(extra))
  s.critMeter.push(...fill(extra))
  s.collection.push(...fill(materials.length - s.collection.length))
  s.rare.counts.push(...fill(variants.length - s.rare.counts.length))
  const records = materials.map(record)
  for (const [variant, m] of s.rare.log) records[m].variants[variant]++
  s.rare.best = fill(variants.length)
  s.rare.broken = fill(variants.length)
  return Object.assign(s, {
    version: 3,
    tech: fill(research.length, false),
    rp: s.found,
    researchTime: 0,
    achievements: fill(achievements.length, false),
    records,
    rebuilds: 0,
    shards: 0,
    perks: fill(perks.length),
    runPeak: 0,
    chamber: 0,
    open: 1,
    contracts: fill(chambers.length),
    carried: fill(chambers.length, -1),
    special: { left: 0, next: 540, stock: 0, done: 0, held: 0, age: 0 },
    elapsed: 0,
    working: 0,
    rules: {
      machines: false,
      upgrades: false,
      parts: false,
      reserve: 0.1,
      strategy: 'balanced',
      last: '',
      count: 0,
    },
  })
}
export function validateProgress(s) {
  const num = (x, n = 1e110) => Number.isFinite(x) && x >= 0 && x <= n
  const int = (x, n) => Number.isInteger(x) && num(x, n)
  const flag = (x) => typeof x === 'boolean'
  const arr = (a, n, fn) => Array.isArray(a) && a.length === n && a.every(fn)
  const r = s.rules,
    e = s.special
  if (!(
    int(s.rp) &&
    num(s.researchTime, 240) &&
    int(s.rebuilds) &&
    int(s.shards) &&
    num(s.runPeak) &&
    arr(
      s.tech,
      research.length,
      (v, i) => flag(v) && (!v || research[i].requires.every((j) => s.tech[j])),
    ) &&
    arr(s.perks, perks.length, (x, i) => int(x, perks[i].max)) &&
    arr(s.achievements, achievements.length, flag) &&
    arr(s.rare.best, variants.length, (v) => num(v)) &&
    arr(s.rare.broken, variants.length, (v) => num(v)) &&
    arr(
      s.records,
      materials.length,
      (x) =>
        x &&
        num(x.earned) &&
        num(x.best) &&
        num(x.fastest) &&
        num(x.date, 9e15) &&
        arr(x.variants, variants.length, (v) => num(v)),
    ) &&
    int(s.open, chambers.length) &&
    int(s.chamber, s.open - 1) &&
    arr(s.contracts, chambers.length, (x) => num(x, 1)) &&
    arr(s.carried, chambers.length, (x) => int(x + 1, s.found + 1)) &&
    int(s.found, lastMaterial) &&
    int(s.material, materials.length - 1) &&
    e &&
    num(e.left, 15) &&
    num(e.next, 900) &&
    int(e.stock, s.found) &&
    num(e.held ?? 0, materials[e.stock].hp) &&
    num(e.age ?? 0) &&
    int(e.done) &&
    (e.left > 0 ? materials[s.material].special : s.material <= s.found) &&
    num(s.elapsed) &&
    num(s.working, 10) &&
    r &&
    flag(r.machines) &&
    flag(r.upgrades) &&
    flag(r.parts) &&
    num(r.reserve, 1) &&
    ['balanced', 'income', 'discovery'].includes(r.strategy) &&
    int(r.count) &&
    typeof r.last === 'string' &&
    r.last.length < 128 &&
    !/[<>&]/.test(r.last)
  ))
    throw Error('Invalid production data.')
  return s
}
