import { extension, variants } from './production.js'
import { initProgress, validateProgress } from './progress.js'
import { fresh } from './economy.js'
import { machines, upgrades, cap, settings } from './config.js'
import { materials } from './materials.js'
export const key = 'crush-core-1',
  backup = key + '-bak'
export const slots = [
  backup,
  backup + '2',
  backup + '3',
  key + '-rebuild',
  key + '-import',
  key + '-v2',
  key + '-original',
  key + '-damaged',
]
export const status = { error: '', conflict: false, last: 0, recovery: false }
const valid = (x, limit = 1e140) => Number.isFinite(x) && x >= 0 && x <= limit
const int = (x, n) => Number.isInteger(x) && valid(x, n)
const array = (xs, len, check) => Array.isArray(xs) && xs.length === len && xs.every(check)
const enums = {
  quality: ['BATTERY', 'BALANCED', 'HIGH', 'ULTRA', 'CUSTOM'],
  intensity: ['Subtle', 'Normal', 'Cinematic'],
  director: ['Auto', 'Fixed', 'Slow', 'Static'],
  notation: ['Short', 'Scientific', 'Engineering'],
}
function assert(ok) {
  if (!ok) throw Error('Invalid or incompatible CRUSH CORE save.')
}
// Accidental damage detection. Retain the plain save format inside a versioned envelope.
function checksum(text) {
  let x = 2166136261
  for (let i = 0; i < text.length; i++) x = Math.imul(x ^ text.charCodeAt(i), 16777619)
  return (x >>> 0).toString(16).padStart(8, '0')
}
export function encode(s) {
  const payload = JSON.stringify(s)
  return JSON.stringify({ format: 'CrushCore/3', checksum: checksum(payload), payload })
}
export function validate(data) {
  let s = typeof data === 'string' ? JSON.parse(data) : structuredClone(data)
  if (s?.format) {
    assert(
      s.format === 'CrushCore/3' && typeof s.payload === 'string' && checksum(s.payload) === s.checksum,
    )
    s = JSON.parse(s.payload)
    assert(s?.version === 3)
  }
  assert(s && [1, 2, 3].includes(s.version))
  const old = s.version < 3
  if (old) {
    if (s.version === 1) s.settings = { ...settings, ...s.settings }
    assert(s.settings && typeof s.settings === 'object')
    if (s.version === 1) {
      Object.assign(s, extension())
      s.rare.counts = Array(6).fill(0)
    }
    const o = s.settings
    assert(['AUTO', 'MEDIUM', 'LOW', 'HIGH', 'ULTRA', ...enums.quality].includes(o.quality))
    s.settings = {
      ...settings,
      ...o,
      quality: { AUTO: 'BALANCED', MEDIUM: 'BALANCED', LOW: 'BATTERY' }[o.quality] || o.quality,
    }
  }
  const d = s.drive,
    r = s.rare,
    N = old ? 12 : machines.length,
    K = old ? 6 : variants.length,
    M = old ? 25 : materials.length
  assert(
    d &&
      r &&
      valid(d.charge, 180) &&
      valid(d.left, old ? 14 : 20) &&
      valid(d.uses) &&
      valid(d.seconds) &&
      array(d.parts, 6, (x) => typeof x === 'boolean') &&
      Number.isInteger(r.type) &&
      int(r.type + 1, K) &&
      valid(r.left, 205) &&
      int(r.seed, 4294967295) &&
      array(r.counts, K, (x) => valid(x)) &&
      Array.isArray(r.log) &&
      r.log.length <= 8 &&
      r.log.every((x) => Array.isArray(x) && int(x[0], K - 1) && int(x[1], M - 1)) &&
      Array.isArray(s.history) &&
      s.history.length <= 360 &&
      s.history.every((x) => valid(x)) &&
      valid(s.sampleCash) &&
      valid(s.sampleTime, 5) &&
      valid(s.stamp, 9e15) &&
      valid(s.cash) &&
      int(s.found, old ? 24 : 39) &&
      int(s.material, M - 1) &&
      (s.material <= s.found || (!old && materials[s.material].special && s.special?.left > 0)) &&
      array(s.levels, N, (l) => int(l, cap)) &&
      s.levels[0] &&
      array(s.mods, upgrades.length, (l, i) => int(l, upgrades[i].max)) &&
      array(s.collection, M, (x) => valid(x)) &&
      array(s.phase, N, (x) => valid(x, 1)) &&
      array(s.critMeter, N, (x) => valid(x, 1)) &&
      valid(s.damage, materials[s.material].hp) &&
      Object.keys(fresh().stats).every((k) => valid(s.stats?.[k])) &&
      typeof s.auto === 'boolean' &&
      Object.keys(settings).every((k) => {
        const x = s.settings?.[k]
        if (k === 'resolution') return x >= 0.45 && valid(x, 1)
        if (k === 'decor' || k === 'angle') return int(x, k === 'decor' ? 5 : 13)
        if (enums[k]) return enums[k].includes(x)
        return typeof settings[k] === 'boolean' ? typeof x === 'boolean' : valid(x, 1)
      }),
  )
  if (old) {
    initProgress(s)
    s.version = 3
  }
  validateProgress(s)
  return s
}
let observed
export function copies() {
  const list = []
  for (const name of slots) {
    try {
      const raw = localStorage.getItem(name)
      if (raw) list.push({ name, state: validate(raw) })
    } catch {}
  }
  return list
}
export function readSave() {
  status.error = ''
  status.recovery = status.conflict = false
  try {
    observed = localStorage.getItem(key) ?? null
    if (observed !== null) {
      const s = validate(observed)
      status.last = s.stamp
      return s
    }
    if (slots.some((k) => localStorage.getItem(k) != null)) throw Error('Primary save missing')
  } catch {
    status.recovery = true
    status.error = 'Save unreadable. Automatic saving is paused.'
    const found = copies()[0]
    if (found) return found.state
  }
  const s = fresh()
  s.settings.reduced = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  return s
}
function current() {
  const raw = localStorage.getItem(key) ?? null
  if (observed !== undefined && raw !== observed) {
    status.conflict = true
    throw Error('This position changed in another tab. Reload to continue.')
  }
  return raw
}
export function checkpoint(s, tag = 'rebuild') {
  try {
    current()
    if (status.recovery || status.conflict) return false
    const raw = encode(s)
    validate(raw)
    localStorage.setItem(key + '-' + tag, raw)
    return localStorage.getItem(key + '-' + tag) === raw
  } catch (e) {
    status.error = e.message
    return false
  }
}
export function save(s, replace = false, now = Date.now(), recover = false) {
  if ((status.recovery && !recover) || status.conflict) return false
  try {
    const prev = current(),
      next = encode({ ...s, stamp: now })
    validate(next)
    if (prev && recover) localStorage.setItem(key + '-damaged', prev)
    if (prev && !recover) {
      validate(prev)
      const ver = JSON.parse(prev).version
      if (ver === 1 || ver === 2) {
        const archive = key + (ver === 1 ? '-original' : '-v2')
        if (!localStorage.getItem(archive)) localStorage.setItem(archive, prev)
      }
      for (let j = 2; j > 0; j--) {
        const old = localStorage.getItem(slots[j - 1])
        if (!old) continue
        try {
          validate(old)
        } catch {
          continue
        }
        localStorage.setItem(slots[j], old)
      }
      localStorage.setItem(backup, prev)
    } else if (!recover) localStorage.setItem(backup, next)
    current()
    localStorage.setItem(key, next)
    observed = next
    status.last = s.stamp = now
    status.recovery = false
    status.error = ''
    return true
  } catch (e) {
    status.error = status.conflict ? e.message : 'Save failed. Export a copy before closing.'
    return false
  }
}
export function resume(game, now = Date.now()) {
  const s = game.s,
    dt = Math.min(game.p.offline, Math.max(0, (now - s.stamp) / 1000))
  const before = game.earned,
    broken = s.stats.broken,
    uses = s.drive.uses,
    levels = s.stats.purchased,
    rare = s.rare.counts.reduce((a, b) => a + b, 0),
    rp = s.rp
  game.earned = 0
  let earned = 0
  try {
    if (dt > 0) game.tick(dt, true)
    earned = game.earned
  } finally {
    game.earned += before
  }
  s.stamp = now
  return {
    seconds: dt,
    earned,
    broken: s.stats.broken - broken,
    uses: s.drive.uses - uses,
    levels: s.stats.purchased - levels,
    rare: s.rare.counts.reduce((a, b) => a + b, 0) - rare,
    rp: s.rp - rp,
  }
}
