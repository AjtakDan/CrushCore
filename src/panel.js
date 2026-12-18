import { chambers } from './progress.js'
import { parts, ready, variants, boost, stages, facility, duration } from './production.js'
import { machines, steps } from './config.js'
import { quote, format } from './economy.js'
export function panel(ui, $, money, time) {
  const game = ui.game,
    s = game.s,
    p = game.p,
    d = s.drive,
    r = s.rare
  const button = $('drive'),
    active = d.left > 0
  button.hidden = !ready(s)
  const text = active
    ? 'OVERDRIVE  ×' + boost(s) + '  ·  ' + d.left.toFixed(1) + 's'
    : d.charge >= 90
      ? 'OVERDRIVE   ' + Math.floor(d.charge / 90) + ' READY   [F]'
      : 'OVERDRIVE   ' + Math.floor((100 * d.charge) / 90) + '%'
  button.textContent = text
  button.style.setProperty(
    '--charge',
    Math.min(100, active ? (100 * d.left) / duration(s) : (100 * d.charge) / 90) + '%',
  )
  button.className = active ? 'active' : d.charge >= 90 ? 'ready' : ''
  $('variant').textContent = r.type < 0 ? '' : variants[r.type].slice(0, 2).join(' · ')
  $('chamberName').textContent = chambers[s.chamber].name
  $('stage').title =
    'Factory controls · ' +
    stages[s.settings.decor ? Math.min(facility(s), s.settings.decor - 1) : facility(s)]
  if (s.special.left)
    $('variant').textContent = ['Special target', $('variant').textContent].filter(Boolean).join(' · ')
  $('perf').hidden = !s.settings.monitor
  if (s.settings.monitor) $('perf').textContent = ui.render.metrics || Math.round(ui.render.fps) + ' FPS'
  $('watch').textContent =
    money(s.cash) +
    '    /    ' +
    money(ui.rate || p.income * boost(s)) +
    '/s     •     ' +
    format(s.stats.broken) +
    ' crushed'
  let next = machines.find((m) => !s.levels[m.i]),
    goal = $('goal')
  goal.hidden = ui.tab !== 0 || (!next && ready(s))
  if (!goal.hidden) {
    let q = ready(s) ? quote(s, next, 1) : quote(s, machines[0], 10 - s.levels[0])
    let f = Math.min(100, (s.cash / q.cost) * 100)
    goal.style.setProperty('--funded', f + '%')
    const rate = ui.rate || p.income,
      left = Math.max(0, q.cost - s.cash)
    const eta = !left ? 'Available' : rate ? '~' + time(Math.ceil(left / rate)) : 'Hold Space'
    goal.innerHTML =
      '<strong>' +
      (ready(s) ? next.name : 'Automatic hammer · Lv 10') +
      '</strong><b>' +
      (f < 1 && f > 0 ? '&lt;1' : Math.floor(f)) +
      '%</b>' +
      '<span>Next unlock · ' +
      money(Math.ceil(left)) +
      ' remaining</span><span>' +
      eta +
      '</span>'
  }
  if (ui.tab === 1 && $('parts'))
    [...$('parts').children].forEach((el, i) => {
      el.disabled = d.parts[i] || !ready(s) || s.cash < parts[i][1]
      el.lastChild.textContent = d.parts[i] ? 'Fitted' : money(parts[i][1])
    })
}
export function equipment(ui, list) {
  const box = document.createElement('details')
  box.innerHTML = '<summary>Overdrive equipment · Hammer Lv 10</summary><div id="parts"></div>'
  parts.forEach(([name, cost, desc], i) => {
    let b = document.createElement('button')
    b.innerHTML = '<span>' + name + '<small>' + desc + '</small></span><b></b>'
    b.onclick = () => {
      if (ui.game.fit(i)) {
        ui.change()
        ui.toast(name + ' fitted')
      }
    }
    box.lastChild.append(b)
  })
  list.append(box)
}
export function historyView(ui, money, time, materials) {
  const s = ui.game.s
  const data = s.history.slice(-(ui.range || 60)),
    max = Math.max(1, ...data)
  let points = data
    .map((v, i) => [(i * 299) / Math.max(1, data.length - 1), 63 - (60 * v) / max].join(','))
    .join(' ')
  return (
    '<h3>Session · ' +
    time(s.stats.seconds - ui.started) +
    ' · ' +
    money(Math.max(0, ui.game.earned - ui.earned)) +
    '</h3><p>Income /s · peak ' +
    money(max) +
    '</p><div id="ranges">' +
    [12, 60, 360]
      .map(
        (n) =>
          '<button data-range="' +
          n +
          '" class="' +
          ((ui.range || 60) === n ? 'good' : '') +
          '">' +
          n / 12 +
          ' min</button>',
      )
      .join('') +
    '</div>' +
    (data.length < 2
      ? '<p>Sampling every five seconds…</p>'
      : '<svg class="graph" viewBox="0 0 300 66"><polyline fill="none" stroke="#ff881e" stroke-width="2" points="' +
        points +
        '"/></svg>') +
    '<h3>Overdrive</h3><p>' +
    format(s.drive.uses) +
    ' activations · ' +
    time(s.drive.seconds) +
    ' active</p><h3>Rare production runs</h3><p>' +
    variants.map(([v], i) => v + ' ' + s.rare.counts[i]).join(' · ') +
    '</p>' +
    variants
      .map(([v], i) =>
        !s.rare.counts[i]
          ? ''
          : '<div class="stat"><span>' +
            v +
            '</span><b>' +
            format(s.rare.broken[i]) +
            ' crushed<br>Best ' +
            money(s.rare.best[i]) +
            '</b></div>',
      )
      .join('') +
    s.rare.log.map(([v, m]) => '<p>' + variants[v][0] + ' ' + materials[m].title + '</p>').join('')
  )
}
