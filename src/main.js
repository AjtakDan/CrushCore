import { importFile, recover, download } from './recovery.js'
import { variants } from './production.js'
import { Game, stage, fresh } from './economy.js'
import { materials } from './materials.js'
import { save, readSave, status, checkpoint, resume, key, slots, encode } from './save.js'
import { AudioEngine } from './audio.js'
import { Renderer } from './render.js'
import { UI, $, time, money, settingsView } from './interface.js'
import { tiers } from './config.js'
async function main() {
  const initial = readSave()
  if (status.recovery) {
    $('loading').textContent = 'AUTOSAVE PAUSED'
    recover($('dialog'), true)
    return
  }
  const game = new Game(initial),
    audio = new AudioEngine(game.s.settings)
  const back = resume(game)
  save(game.s)
  const render = await new Renderer().init($('world'), game.s),
    view = render.view
  const ui = new UI(game, render, change),
    dialog = $('dialog')
  let last = performance.now(),
    held = false,
    point = null,
    suspended = false,
    manualQueued = 0,
    dirty = false
  function persist(replace = false) {
    if (status.conflict) return false
    if (!save(game.s, replace)) {
      ui.toast(status.error)
      return false
    }
    if ($('saved')) $('saved').textContent = 'Saved locally · ' + new Date(status.last).toLocaleString()
    return true
  }
  function change() {
    dirty = false
    audio.room = game.s.chamber
    audio.hot = game.s.drive.left > 0
    render.sync(game.s)
    render.batchSize(game.p.total)
    ui.update()
    audio.motors(game.p)
    persist()
  }
  $('drive').onclick = () => {
    if (game.activate()) change()
  }
  render.onPrepare = (e) => audio.prepare?.(e)
  render.onImpact = (e, big) => {
    ui.hit(e)
    audio.variant = game.s.rare.type
    audio.hit({ ...e, count: big ? 1 : 0 }, render.target.m, game.p.hz[e.i])
  }
  render.target.debris.onBounce = (b, v) => audio.bounce?.(b, v)
  ui.feedback = (event) => audio.signal?.(event)
  ui.rebuild = () => {
    if (game.s.special.left || !checkpoint(game.s)) return false
    const before = structuredClone(game.s)
    if (!game.rebuild()) return false
    if (!persist()) {
      game.s = before
      game.refresh()
      render.sync(game.s, false)
      return false
    }
    ui.earned = game.earned = 0
    ui.started = game.s.stats.seconds
    audio.signal?.('rebuild')
    render.sync(game.s, false)
    if (!game.s.settings.reduced && game.s.settings.effects) {
      render.extract(game.s.shards - before.shards)
    }
    ui.open(0)
    change()
    return true
  }
  ui.setting = (k) => {
    audio.start()
    audio.update(game.s.settings)
    audio.motors(game.p)
    if (['quality', 'adaptive', 'battery', 'resolution', 'optics', 'effects', 'shadows'].includes(k)) {
      render.autoQuality = 3
      render.throttled = false
      render.configure()
    }
    render.bloom()
    ui.update()
    persist()
  }
  game.emit = (name, data) => {
    if (['material', 'automation', 'achievement', 'facility', 'research', 'perk', 'chamber'].includes(name))
      dirty = true
    if (name === 'achievement' || name === 'facility') {
      ui.toast(name === 'achievement' ? 'Achievement · ' + data.name : 'New chamber online', true)
      audio.signal?.('achievement')
    }
    if (name === 'material' && data?.special) {
      ui.toast('Special delivery · ' + data.name, true)
      view.cue(13)
      audio.signal?.('rare')
    }
    if (name === 'ignite' || name === 'vent') {
      audio.hot = name === 'ignite'
      audio.motors(game.p)
      audio.note(audio.hot ? 168 : 1850, 0.55, 0.18, audio.hot ? 'triangle' : 'noise', 42)
      audio.signal?.(name)
      view.cue(1)
    }
    if (name === 'rare') {
      audio.signal?.('rare')
      view.cue(12)
      ui.toast(variants[data][0] + ' run', true)
    }
    if (name === 'hit') {
      render.hit(data)
    }
    if (name === 'purchase') {
      const { d, l, n } = data,
        big = !d.upgrade && (!l || stage(l + n) > stage(l))
      audio.action(big)
      const old = game.p.income || game.p.projected
      queueMicrotask(() => {
        const row = ui.rows.find((x) => x.d === d),
          gain = ((game.p.income ? game.p.income : game.p.projected) / old - 1) * 100
        if (!d.upgrade) render.highlight(d.i)
        if (row && !game.s.settings.reduced) {
          row.el
            .querySelector('img')
            ?.animate(
              [{ transform: 'scale(.9)' }, { transform: 'scale(1.08)' }, { transform: 'none' }],
              360,
            )
          row.l1.animate(
            [
              { color: '#96ffc6', transform: 'translateY(4px)' },
              { color: '#bbb', transform: 'none' },
            ],
            480,
          )
          if (gain > 0) {
            const badge = document.createElement('b')
            badge.className = 'gain'
            badge.textContent = '+' + gain.toPrecision(2) + '%'
            row.el.append(badge)
            setTimeout(() => badge.remove(), 800)
          }
        }
      })
      if (big) view.cue(d.i === 3 ? 3 : d.i === 2 ? 4 : 0)
      if (big) {
        if (view.direct) view.swoop = 0.49
        ui.toast(
          !d.i && l < 10
            ? 'Automatic drive engaged'
            : d.name + ' · ' + (!l ? 'Installed' : tiers[stage(l + n)]),
        )
      }
    }
    if (name === 'discovery') {
      ui.toast('Discovered · ' + data.name)
      audio.action(true)
    }
  }
  function replace(s) {
    ui.started = s.stats.seconds
    ui.earned = game.earned = 0
    ui.recent = []
    game.clock = s.stamp
    game.s = s
    game.combo = 0
    game.cool = 0
    game.refresh()
    audio.update(s.settings)
    render.sync(s, false)
    render.configure()
    ui.open(0)
    change()
    dialog.close()
  }
  function welcome(r) {
    if (dialog.open && r.seconds >= 15 && r.earned) dialog.close()
    if (r.seconds < 15 || !r.earned) return
    dialog.innerHTML =
      '<h2>Welcome back</h2><p>Your machines ran for ' +
      time(r.seconds) +
      ' while you were away.</p><h2 class="good">+' +
      money(r.earned) +
      '</h2><p>' +
      Math.floor(r.broken).toLocaleString('en-US') +
      ' objects crushed · ' +
      time(game.p.offline) +
      ' offline limit</p><p>' +
      r.levels +
      ' levels bought · ' +
      r.uses +
      ' Overdrives · ' +
      r.rare +
      ' rare runs · +' +
      r.rp +
      ' RP</p><div class="actions"><button class="primary">Continue</button></div>'
    dialog.querySelector('button').onclick = () => dialog.close()
    dialog.showModal()
  }
  const setSound = () => {
    const o = game.s.settings
    o.sound = !o.sound
    audio.start()
    audio.update(o)
    audio.motors(game.p)
    persist()
    ui.update()
  }
  $('sound').onclick = setSound
  $('options').onclick = () => {
    const s = game.s,
      o = s.settings
    settingsView(ui, dialog)
    $('saveNow').onclick = () => {
      if (!persist()) $('saved').textContent = status.error
    }
    $('backups').onclick = () =>
      recover(dialog, false, () => {
        suspended = true
      })
    $('full').onclick = () =>
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement
            .requestFullscreen()
            .catch(() => ($('saved').textContent = 'Fullscreen unavailable'))
    $('close').onclick = () => dialog.close()
    $('reset').onclick = () => {
      if (
        !confirm(
          'Clear ALL CRUSH CORE progress, including all local backups and Core Shards? Export first to keep a copy.',
        )
      )
        return
      const next = fresh()
      if (!save(next, true)) return ui.toast(status.error)
      for (const name of slots) localStorage.removeItem(name)
      replace(next)
    }
    $('export').onclick = () => {
      persist()
      download(encode(game.s))
    }
    $('import').onclick = () => $('file').click()
    $('file').onchange = async (e) => {
      try {
        const file = e.target.files[0]
        if (!file) return
        const next = await importFile(file)
        if (
          confirm('Replace progress with this save? A copy of the current game will be kept in Backups.')
        ) {
          if (!checkpoint(game.s, 'import') || !save(next, true)) throw Error()
          replace(next)
        }
      } catch {
        $('error').textContent = status.error || 'Unable to load this save. Check the file and version.'
      }
      e.target.value = ''
    }
    dialog.showModal()
  }
  const cam = $('camera')
  $('cam').onclick = () => (cam.hidden = !cam.hidden)
  $('orbit').onclick = () => {
    view.orbit = !view.orbit
    cam.hidden = true
    ui.toast('Auto-orbit ' + (view.orbit ? 'on' : 'off'))
  }
  $('inspect').onclick = () => {
    view.zoom = view.zoom > 1.3 ? 1 : 1.75
    cam.hidden = true
  }
  $('resetCam').onclick = () => {
    view.reset()
    cam.hidden = true
  }
  let mode = 0
  $('cinema').onclick = $('exit').onclick = () => {
    mode = (mode + 1) % 3
    ui.hide()
    document.body.classList.toggle('cinematic', mode > 0)
    document.body.classList.toggle('clean', mode === 2)
    if (mode !== 2) view.director(mode === 1)
    if (mode === 2) view.direct = true
    cam.hidden = true
    render.fit()
  }
  document.addEventListener('pointerdown', (e) => {
    audio.start()
    audio.motors(game.p)
    if (!cam.contains(e.target) && e.target.closest('button') !== $('cam')) cam.hidden = true
  })
  const canvas = $('world')
  canvas.onpointerdown = (e) => {
    if (render.extraction?.root.visible) {
      render.extraction.stop(render)
      return
    }
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    point = { x: e.clientX, y: e.clientY, t: performance.now(), drag: false }
  }
  canvas.onpointermove = (e) => {
    if (!point) return
    const dx = e.clientX - point.x,
      dy = e.clientY - point.y
    if (point.drag || Math.hypot(dx, dy) > 4) {
      view.drag(dx, dy)
      point.drag = true
      point.x = e.clientX
      point.y = e.clientY
    }
  }
  canvas.onpointerup = () => {
    if (point && !point.drag && !point.hit) manualQueued = 0.2
    point = null
  }
  canvas.onpointercancel = () => (point = null)
  canvas.onwheel = (e) => {
    view.wheel(e.deltaY)
    e.preventDefault()
  }
  window.onkeydown = (e) => {
    if (
      document.querySelector('dialog[open]') ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.target.matches('input,select,textarea')
    )
      return
    audio.start()
    audio.motors(game.p)
    if (e.code === 'Escape' || e.code === 'Space') render.extraction?.stop(render)
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) {
        held = true
        manualQueued = 0.15
      }
    }
    if (e.repeat) return
    if (e.code === 'KeyS' && persist()) ui.toast('Saved locally')
    if (e.code === 'KeyV') {
      if (!mode) $('cinema').click()
      view.next()
    }
    if (/^Digit[1-5]$/.test(e.code)) ui.chamber(+e.code.slice(-1) - 1)
    const k = {
      KeyF: 'drive',
      KeyR: 'resetCam',
      KeyI: 'inspect',
      KeyC: 'cinema',
      KeyO: 'orbit',
      KeyM: 'sound',
    }[e.code]
    if (k) $(k).click()
    if (e.code === 'Escape') {
      cam.hidden = true
      if (mode) {
        mode = 2
        $('exit').click()
      }
    }
  }
  window.onkeyup = (e) => {
    if (e.code === 'Space') held = false
  }
  window.onblur = () => {
    held = false
    point = null
  }
  function sleep() {
    if (suspended) return
    suspended = true
    held = false
    point = null
    persist()
    audio.c?.suspend()
  }
  function wake() {
    if (!suspended) return
    if (status.conflict) return location.reload()
    const latest = readSave()
    if (status.recovery) return location.reload()
    if (latest.stamp !== game.s.stamp) {
      game.clock = latest.stamp
      game.s = latest
      game.refresh()
      audio.update(latest.settings)
      render.sync(latest, false)
      render.configure()
    }
    suspended = false
    last = performance.now()
    const restored = resume(game)
    audio.room = game.s.chamber
    audio.hot = game.s.drive.left > 0
    audio.motors(game.p)
    persist()
    audio.c?.resume()
    render.sync(game.s, false)
    welcome(restored)
  }
  window.addEventListener('storage', (e) => {
    if (e.key !== key && e.key !== null) return
    if (suspended) return
    status.conflict = true
    status.error = 'Another tab changed this save. Reload to continue.'
    suspended = true
    audio.c?.suspend()
    const notice = document.createElement('dialog')
    notice.innerHTML =
      '<h2>Save changed</h2><p>Another tab wrote to this position. This tab has stopped to protect the newer save.</p><div class="actions"><button>Export this tab</button><button class="primary">Reload newest save</button></div>'
    notice.oncancel = (e) => e.preventDefault()
    document.body.append(notice)
    notice.querySelector('button').onclick = () => download(encode(game.s))
    notice.querySelector('.primary').onclick = () => location.reload()
    notice.showModal()
  })
  document.onvisibilitychange = () => (document.hidden ? sleep() : wake())
  window.onpagehide = sleep
  window.onpageshow = wake
  if (document.hidden) sleep()
  setInterval(() => {
    if (!suspended) persist()
  }, 3000)
  function loop(t) {
    requestAnimationFrame(loop)
    if (suspended || document.hidden) return
    const dt = Math.max(0, (t - last) / 1000)
    if ((game.s.settings.battery || game.s.settings.quality === 'BATTERY') && dt < 0.032) return
    last = t
    render.batchSize(game.p.total)
    if (dt > 12) {
      game.s.stamp = Date.now() - dt * 1000
      const r = resume(game)
      render.sync(game.s, false)
      render.batchSize(game.p.total)
      audio.hot = game.s.drive.left > 0
      audio.motors(game.p)
      persist()
      welcome(r)
    } else game.tick(dt)
    if (dirty) change()
    if (
      !document.querySelector('dialog[open]') &&
      (held || manualQueued > 0 || (point && !point.drag && t - point.t > 112))
    ) {
      if (game.strike()) {
        if (!game.p.total) persist()
        manualQueued = 0
        if (point) point.hit = true
      }
    }
    manualQueued -= dt
    const previous = render.target.lift
    if (!game.s.settings.reduced && Math.floor(render.t / 19) !== audio.ventIndex) {
      audio.ventIndex = Math.floor(render.t / 19)
      audio.note(1210, 0.58, 0.04, 'noise', 450, 0.01, 'ambient')
    }
    render.draw(dt)
    if (previous < 0 && render.target.lift === 0) audio.note(131, 0.136, 0.095, 'triangle', 54)
    if (!game.s.drive.left && audio.hot) {
      audio.hot = false
      audio.motors(game.p)
    }
    ui.frame(dt, t / 1000)
  }
  if (DEV)
    window.lab = {
      game,
      render,
      audio,
      ui,
      replace,
      change,
      skip: (dt) => {
        game.tick(dt, true)
        change()
      },
      jump(n, material, lv = 10) {
        const s = fresh()
        s.auto = false
        s.found = 39
        if (material >= 40) s.special.left = 15
        s.material = material
        s.cash = 24860
        for (let i = 0; i < n; i++) s.levels[i] = Array.isArray(lv) ? lv[i] : lv
        s.stats.broken = 1284
        s.stats.strikes = 14800
        s.damage = materials[material].hp * 0.38
        replace(s)
      },
    }
  audio.room = game.s.chamber
  audio.hot = game.s.drive.left > 0
  $('loading').remove()
  welcome(back)
  requestAnimationFrame(loop)
}
main().catch((e) => {
  console.error(e)
  $('loading').textContent = 'Unable to initialize. Enable WebGL 2 and reload.'
})
