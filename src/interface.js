import { Hub, hubLinks } from './hub.js'
import { research, achievements } from './progress.js'
export { settingsView } from './settings.js'
import { panel, equipment, historyView } from './panel.js'
import { boost, variants } from './production.js'
import { machines, upgrades, steps, tiers, balance } from './config.js'
import { quote, preview, format as baseFormat, choose, power } from './economy.js'
import { materials } from './materials.js'
export const $ = (id) => document.getElementById(id)
const paths = {
  check: 'M2 12l3-3 5 5L20 4l3 3-13 13z',
  recycle:
    'M8 6l4-5 4 5h-3v2H9V6zM9 10l-4 7h3v4H2q-2 0-1-2l5-9zM10 19l5-4v2h4l-3-5-2 1 1-7 7 3-2 1 4 8q1 3-2 3h-7v2z',
  lab: 'M7 1h10v3h-1v5l6 10q2 4-2 4H4q-4 0-2-4L8 9V4H7zm4 3v6l-3 5h8l-3-5V4z',
  sound: 'M2 9h5l6-5v16l-6-5H2zm14-3q6 6 0 12l-1.6-1.6q4-4.4 0-8.8zm3-3q10 9 0 18l-1.5-1.5q8-7.5 0-15z',
  mute: 'M2 9h5l6-5v16l-6-5H2zm13 0 1.5-1.5L19 10l2.5-2.5L23 9l-2.5 2.5L23 14l-1.5 1.5L19 13l-2.5 2.5L15 14l2.5-2.5z',
  options:
    'M9.8 1h4.4l.56 2.6 2 .86L19 3.1l3 3-1.4 2.22.8 2.03L24 11v3l-2.6.66-.86 1.94L22 19l-3 3-2.36-1.44-1.9.8L14 24h-4l-.68-2.64-2-.82L5 22l-3-3 1.4-2.33-.8-1.94L0 14v-3.5l2.6-.61.84-1.94L2 5.7l3-3 2.27 1.4 1.98-.84z M12 7.6a4.8 4.8 0 1 0 .01 9.6A4.8 4.8 0 1 0 12 7.6Z',
  cam: 'M3 6h4l2-3h6l2 3h4q2 0 2 2v11q0 2-2 2H3q-2 0-2-2V8q0-2 2-2M12 8a5.6 5.6 0 1 0 .01 11.2A5.6 5.6 0 1 0 12 8M12 10a3.6 3.6 0 1 0 .01 7.2A3.6 3.6 0 1 0 12 10 M4 8v2h2V8z',
  lock: 'M4 10h1V7a7 7 0 1 1 14 0v3h1q2 0 2 2v9q0 2-2 2H4q-2 0-2-2v-9q0-2 2-2M8 10h8V7a4 4 0 1 0-8 0zM11 16v4h2v-4a2 2 0 1 0-2 0',
  bolt: 'M13 1h6l-5 8h7L8 23l2-10H4Z',
  up: 'M2 10 12 2l10 8v5l-10-8-10 8zm0 9 10-8 10 8v5l-10-8-10 8z',
  cube: 'M12 1 23 7v11l-11 6-11-6V7zm0 3L5 8l7 4 7-4zm-8 6v6l7 4v-6zm16 0-7 4v6l7-4z',
}
export const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill-rule="evenodd" d="' + paths[k] + '"/></svg>'
const put = (el, text) => {
  if (el.textContent !== String(text)) el.textContent = text
}
let notation
function format(n) {
  if (!Number.isFinite(n) || n < 1000 || notation === 'Short' || !notation) return baseFormat(n)
  if (notation === 'Scientific') return n.toExponential(2).replace('+', '')
  const exponent = Math.floor(Math.log10(n) / 3) * 3
  const digits = Number((n / 10 ** exponent).toPrecision(3))
  return digits >= 1000 ? '1e' + (exponent + 3) : digits + 'e' + exponent
}
export const money = (x) =>
  '$' + (x < 99999 && notation === 'Short' ? Math.floor(x).toLocaleString('en-US') : format(x))
const stat = (key, v) => '<div class="stat"><span>' + key + '</span><b>' + v + '</b></div>'
export const time = (t) =>
  !Number.isFinite(t)
    ? '—'
    : t >= 86400
      ? format(t / 86400) + 'd'
      : (t >= 3600 ? Math.floor(t / 3600) + 'h ' : '') +
        (t >= 60 ? (Math.floor(t / 60) % 60) + 'm ' : '') +
        Math.floor(t % 60) +
        's'
const tabs = [...document.querySelectorAll('nav button')],
  bulk = [...$('bulk').children]
export class UI {
  constructor(game, render, change) {
    this.game = game
    notation = game.s.settings.notation
    this.hub = new Hub(this, { $, money, time, format, icon })
    $('stage').onclick = () => this.hub.open('chambers')
    this.started = game.s.stats.seconds
    this.earned = game.earned
    $('list').addEventListener('click', (e) => {
      const link = e.target.closest('[data-page]')
      if (link) return this.hub.open(link.dataset.page)
      if (e.target.dataset.range) {
        this.range = +e.target.dataset.range
        this.stats()
      }
    })
    this.render = render
    this.change = change
    this.qty = 1
    this.cash = game.s.cash
    this.lastReward = 0
    this.next = 0
    this.lastStats = 0
    this.recent = []
    $('cam').innerHTML = icon('cam')
    $('options').innerHTML = icon('options')
    tabs.forEach((b, i) => (b.onclick = () => this.open(i)))
    bulk.forEach(
      (b, i) =>
        (b.onclick = () => {
          bulk.forEach((c) => c.classList.toggle('on', b === c))
          this.qty = [1, 10, 25, 100, Infinity][i]
          this.update()
        }),
    )
    $('list').onscroll = () => this.hide()
    this.open(0)
  }
  chamber(i) {
    if (i === this.game.s.chamber) return $('hub').close()
    if (!this.game.switchChamber(i))
      return this.toast(this.game.s.special.left ? 'Special run in progress' : 'Chamber unavailable')
    this.feedback?.('chamber')
    this.change()
    $('hub').close()
  }
  hide() {
    this.hover = null
    $('tip').hidden = true
  }
  open(tab) {
    this.hide()
    this.tab = tab
    this.lastStats = 0
    this.rows = []
    const list = $('list')
    tabs.forEach((b, i) => b.classList.toggle('on', i === tab))
    $('bulk').hidden = tab > 1
    list.replaceChildren()
    list.scrollTop = 0
    if (tab === 1 || tab === 2) list.innerHTML = hubLinks(this.game.s, tab)
    if (tab === 1) equipment(this, list)
    if (tab === 2) {
      const b = document.createElement('button')
      b.className = 'switch'
      b.id = 'auto'
      b.onclick = () => {
        const s = this.game.s
        if (s.special.left) return this.toast('Special run in progress')
        this.game.select(s.auto ? s.material : choose(s, this.game.p.limit), !s.auto)
        this.change()
      }
      list.append(b)
    }
    if (tab < 3)
      for (const d of [machines, upgrades, materials][tab]) {
        if (d.special) continue
        const el = document.createElement('button')
        el.className = 'row ' + ['machine', 'mod', 'mat'][tab]
        const img =
          tab === 1
            ? icon(['bolt', 'up', 'cube', 'options'][d.i % 4])
            : '<img alt="" src="' + renderURL(this.render, tab, d.i) + '">'
        el.innerHTML =
          img +
          '<div class="info"><strong>' +
          (d.title || d.name) +
          '</strong><small></small><small></small></div><div class="price"></div>'
        const [l1, l2] = el.querySelectorAll('small')
        const row = { el, l1, l2, price: el.lastChild, d }
        el.onclick = () => {
          if (tab === 2) {
            if (this.game.s.special.left) return this.toast('Special run in progress')
            if ((this.game.s.rebuilds ? this.game.p.limit : this.game.s.found) >= d.i) {
              this.game.select(d.i)
              this.change()
            } else this.toast('Requires ' + format(d.gate) + ' power')
            return
          }
          if (this.game.buy(d, this.qty)) {
            el.classList.remove('bought')
            void el.offsetWidth
            el.classList.add('bought')
            this.change()
          } else {
            const q = quote(this.game.s, d, this.qty)
            this.toast(
              q.n
                ? 'Need ' + money(Math.ceil(q.cost - this.game.s.cash)) + ' more'
                : 'Maximum level reached',
            )
          }
        }
        el.onpointerenter = (e) => {
          if (e.pointerType === 'touch') return
          this.hover = row
          this.tip(row)
        }
        el.onpointerleave = () => this.hide()
        el.onfocus = () => {
          if (el.matches(':focus-visible')) {
            this.hover = row
            this.tip(row)
          }
        }
        el.onblur = () => this.hide()
        this.rows.push(row)
        list.append(el)
      }
    this.update()
  }
  tip({ d, el }) {
    const tip = $('tip'),
      { s, p } = this.game
    let html = '<strong>' + (d.title || d.name) + '</strong>'
    if (this.tab === 2) {
      const q = power(s, d.i)
      html +=
        stat('Durability', format(d.hp)) +
        stat('Hardness', d.hard + '×') +
        stat('Per damage', '$' + format(q.pay)) +
        stat('Break reward', money(q.bonus)) +
        stat('Auto income', money(q.income) + '/s') +
        stat('Crushed', format(s.collection[d.i])) +
        stat('Power needed', format(d.gate))
    } else {
      const q = quote(s, d, this.qty),
        a = preview(s, d, q.n),
        before = p.income || p.projected,
        after = p.income ? a.income : a.projected
      const level = q.l + q.n
      html += '<p>' + d.info + '</p>' + stat('Level', q.l + ' → ' + level)
      if (!d.upgrade) {
        html += stat('Rig DPS', format(p.dps[d.i]) + ' → ' + format(a.dps[d.i]))
        const next = steps.find((x) => x > q.l)
        if (next)
          html += stat('Next build', tiers[steps.indexOf(next) + 1] + ' · Lv ' + next + ' ×' + balance.step)
      }
      if (a.manual !== p.manual) html += stat('Manual force', format(p.manual) + ' → ' + format(a.manual))
      if (d.upgrade) {
        const value = d.value
        const effect = (l) =>
          value >= 1 && d.i !== 11
            ? '×' + format(value ** l)
            : d.i === 11
              ? '+' + l + 'h'
              : d.i === 5 || d.i === 28
                ? '+' + format(l * value) + '×'
                : '+' + format(l * value * 100) + '%'
        html += stat('Combined effect', effect(q.l) + ' → ' + effect(level))
      }
      if (d.upgrade && d.i === 11) html += stat('Offline cap', time(a.offline))
      else
        html +=
          stat(
            p.income ? 'Auto income' : 'With held strikes',
            money(before) + ' → ' + money(after) + '/s',
          ) + stat('Improvement', format(100 * (after / before - 1)) + '%')
      if (q.n)
        html +=
          stat('Buy ×' + q.n, money(Math.ceil(q.cost))) +
          stat(
            'Available',
            q.ok ? 'Now' : p.income ? time(Math.ceil((q.cost - s.cash) / p.income)) : 'Strike to earn',
          )
      if (!p.income && a.income) html += stat('New automatic rate', money(a.income) + '/s')
      if (el.classList.contains('rec')) html += '<p class="good">Recommended for income per dollar</p>'
    }
    if (tip.innerHTML !== html) tip.innerHTML = html
    tip.hidden = false
    const r = el.getBoundingClientRect()
    tip.style.top =
      Math.max(
        document.querySelector('header').offsetHeight + 9,
        Math.min(innerHeight - tip.offsetHeight - 9, r.top + r.height / 2 - tip.offsetHeight / 2),
      ) + 'px'
    tip.style.left = r.left - tip.offsetWidth - 22 + 'px'
  }
  update() {
    const { s, p } = this.game
    if (this.sound !== s.settings.sound) {
      this.sound = s.settings.sound
      $('sound').innerHTML = icon(this.sound ? 'sound' : 'mute')
    }
    document.body.classList.toggle('reduced', s.settings.reduced)
    notation = s.settings.notation
    document.body.classList.toggle('compact', s.settings.compact)

    put(
      $('material'),
      materials[s.material].title + (this.render.batch > 1 ? ' ×' + format(this.render.batch) : ''),
    )
    $('prompt').hidden = !!s.stats.strikes
    this.recent = this.recent.filter((e) => performance.now() - e.at < 2000)
    const manual = this.recent.reduce((a, e) => a + e.dmg, 0) / 2,
      extra = this.recent.reduce((a, e) => a + e.gain, 0) / 2
    panel(this, $, money, time)
    const v = variants[s.rare.type],
      factor = boost(s) * (v?.[2] || 1) * (s.tech[12] && [1, 2].includes(s.rare.type) ? 1.18 : 1),
      recovery = s.tech[32] && v ? 1.14 : 1
    const rate =
      boost(s) * Math.max(0, p.income - p.background[s.chamber]) +
      p.total *
        factor *
        (p.pay * (v?.[3] || 1) + (p.bonus * recovery * (v?.[4] || 1)) / materials[s.material].hp)
    this.rate = rate + extra
    this.hub.refresh()
    this.speed = (p.total * factor + manual) / materials[s.material].hp
    put($('rate'), '+ ' + money(rate + extra) + ' /s')
    put($('dps'), format(p.total * factor + manual))
    put($('crushed'), format(s.stats.broken))
    put($('combo'), '×' + this.game.combo)
    if (this.tab === 3) {
      if (!this.lastStats || performance.now() - this.lastStats > 500) {
        this.stats()
        this.lastStats = performance.now()
      }
      return
    }
    if (this.tab === 2) {
      put(
        $('auto'),
        'Auto-select ' +
          (s.tech[18] && s.rules.strategy === 'discovery' ? 'undiscovered targets' : 'best material') +
          ' · ' +
          (s.auto ? 'On' : 'Off'),
      )
      $('auto').classList.toggle('on', s.auto)
      for (const { el, d, l1, l2, price } of this.rows) {
        const open = (s.rebuilds ? p.limit : s.found) >= d.i
        el.classList.toggle('locked', !open)
        el.classList.toggle('active', s.material === d.i)
        put(l1, open ? 'Crushed  ' + format(s.collection[d.i]) : format(d.gate) + ' power')
        put(l2, open ? money(power(s, d.i).income) + ' /s' : '')
        put(price, !open ? 'Locked' : s.material === d.i ? 'Active' : 'Select')
      }
    } else {
      let best = 0,
        rec = null
      for (const row of this.rows) {
        const { d, el, l1, l2, price } = row,
          q = quote(s, d, this.qty),
          str = q.n ? money(Math.ceil(q.cost)) : 'MAX'
        const lock = !d.upgrade && !q.l && !q.ok
        el.classList.toggle('locked', lock)
        price.classList.toggle('near', !q.ok && s.cash > q.cost * 0.8)
        if (q.ok && row.available === false)
          price.animate([{ filter: 'brightness(1.7)' }, { filter: 'none' }], 480)
        row.available = q.ok
        price.classList.toggle('buy', q.ok)
        price.classList.toggle('long', str.length >= 8 || (lock && str.length >= 6))
        price.classList.toggle('done', !q.n)
        if (row.key !== str + lock) {
          price.innerHTML = (lock ? icon('lock') : '') + str
          row.key = str + lock
        }
        put(
          l1,
          'Lv ' +
            q.l +
            (!d.upgrade && q.l && steps.find((x) => x > q.l) ? ' → ' + steps.find((x) => x > q.l) : '') +
            (d.upgrade ? ' / ' + d.max : '') +
            (this.qty === Infinity && q.ok ? '  +' + q.n : ''),
        )
        put(l2, d.upgrade ? d.info : !d.i && q.l < 10 ? 'Auto at Lv 10' : 'DPS  ' + format(p.dps[d.i]))
        if (q.ok && s.settings.recommend) {
          const a = preview(s, d, q.n),
            score = (p.income ? a.income - p.income : a.projected - p.projected) / q.cost
          if (score > best) {
            best = score
            rec = el
          }
        }
      }
      for (let { el } of this.rows) el.classList.toggle('rec', rec === el)
    }
    if (this.hover) this.tip(this.hover)
  }
  stats() {
    const { s, p } = this.game,
      a = s.stats
    $('list').innerHTML =
      hubLinks(s, 3) +
      historyView(this, money, time, materials) +
      '<h3>Production</h3>' +
      stat('Current income', money(this.rate) + '/s') +
      stat('Current DPS', $('dps').textContent) +
      stat('Estimated breaks /s', this.speed > 0 && this.speed < 0.01 ? '<0.01' : format(this.speed)) +
      stat(
        'Mean target lifetime',
        !this.speed ? '—' : this.speed > 1 ? format(1000 / this.speed) + ' ms' : time(1 / this.speed),
      ) +
      stat('Power', format(p.rating)) +
      stat('Research', s.tech.filter(Boolean).length + ' / ' + research.length) +
      stat('Achievements', s.achievements.filter(Boolean).length + ' / ' + achievements.length) +
      stat('Core Rebuilds', s.rebuilds) +
      stat(
        'Next discovery',
        materials[s.found + 1] && !materials[s.found + 1].special
          ? format(materials[s.found + 1].gate) + ' power'
          : 'Complete',
      ) +
      stat('Manual strike', format(p.manual)) +
      stat('Strikes per second', format(1 / p.interval)) +
      stat('Critical chance', Math.round(p.chance * 1000) / 10 + '%') +
      stat('Critical damage', format(p.crit) + '×') +
      stat('Offline limit', time(p.offline)) +
      '<h3>Lifetime</h3>' +
      [
        ['Total earned', money(a.earned)],
        ['Damage dealt', format(a.damage)],
        ['Objects destroyed', format(a.broken)],
        ['Strikes', format(a.strikes)],
        ['Manual strikes', format(a.manual)],
        ['Critical hits', format(a.crit)],
        ['Machine levels bought', format(a.purchased)],
        ['Materials discovered', s.found + 1 + ' / ' + materials.filter((m) => !m.special).length],
        ['Peak DPS', format(a.peak)],
        ['Peak income', money(a.income) + '/s'],
        ['Time played', time(a.seconds)],
        ['Best break reward', money(a.record)],
      ]
        .map((x) => stat(...x))
        .join('')
  }
  frame(dt, t) {
    const s = this.game.s
    this.cash += (s.cash - this.cash) * (1 - Math.exp(-dt * 17))
    if (Math.abs(this.cash - s.cash) < 0.08 || this.cash > s.cash) this.cash = s.cash
    put($('money'), money(this.cash))
    if (t > this.next) {
      this.next = t + 0.157
      this.update()
    }
    const f = 1 - this.render.progress
    if (this.hp !== f) {
      this.hp = f
      $('fill').style.transform = 'scaleX(' + f + ')'
      put($('hp'), Math.ceil(f * 100) + '%')
    }
  }
  hit(e) {
    if (e.manual) this.recent.push({ at: performance.now(), ...e })
    const opts = this.game.s.settings
    if (!opts.float || performance.now() - this.lastReward < 330) return
    this.lastReward = performance.now()
    const el = document.createElement('div')
    el.className = 'reward' + (e.critical ? ' crit' : '')
    el.textContent = (e.critical ? 'CRIT  ' : '') + '+' + money(e.gain)
    $('overlay').querySelector('.reward')?.remove()
    $('overlay').append(el)
    setTimeout(() => el.remove(), 780)
  }
  toast(text, optional = false) {
    if (optional && !this.game.s.settings.notify) return
    const el = $('toast')
    put(el, text)
    el.classList.add('show')
    clearTimeout(this.timer)
    this.timer = setTimeout(() => el.classList.remove('show'), 2330)
  }
}
function renderURL(renderer, tab, i) {
  return renderer.icons[tab === 2 ? machines.length + i : i]
}
