import { stages, facility } from './production.js'
import { shotNames } from './camera.js'

export function settingsView(ui, dialog) {
  const s = ui.game.s,
    o = s.settings
  const choices = {
    quality: ['BATTERY', 'BALANCED', 'HIGH', 'ULTRA', 'CUSTOM'],
    intensity: ['Subtle', 'Normal', 'Cinematic'],
    notation: ['Short', 'Scientific', 'Engineering'],
    director: ['Auto', 'Fixed', 'Slow', 'Static'],
    decor: ['Latest', ...stages.slice(0, facility(s) + 1)],
    angle: shotNames,
  }
  const input = (k, title) => {
    const id = k === 'quality' || k === 'decor' ? k : 'set-' + k
    const v = o[k]
    let control
    if (choices[k]) {
      control =
        '<select id="' +
        id +
        '">' +
        choices[k]
          .map((x, i) => {
            const value = typeof v === 'number' ? i : x
            return (
              '<option value="' + value + '"' + (v === value ? ' selected' : '') + '>' + x + '</option>'
            )
          })
          .join('') +
        '</select>'
    } else if (typeof v === 'boolean') {
      control = '<input id="' + id + '" type="checkbox"' + (v ? ' checked' : '') + '>'
    } else {
      control =
        '<input id="' +
        id +
        '" type="range" min="' +
        (k === 'resolution' ? 0.45 : 0) +
        '" max="1" step=".01" value="' +
        v +
        '">'
    }
    return '<label>' + title + control + '</label>'
  }
  const section = (name, fields) =>
    '<section><h3>' +
    name +
    '</h3>' +
    Object.entries(fields)
      .map(([k, t]) => input(k, t))
      .join('') +
    '</section>'
  dialog.classList.add('preferences')
  dialog.addEventListener('close', () => dialog.classList.remove('preferences'), { once: true })
  dialog.innerHTML =
    '<h2>Settings</h2><div class="settingGrid"><div>' +
    section('Graphics', {
      quality: 'Render quality',
      decor: 'Workshop appearance',
      adaptive: 'Adaptive quality',
      battery: 'Battery saver · 30 FPS',
      monitor: 'Performance monitor',
    }) +
    '<details id="custom"><summary>Custom graphics</summary>' +
    input('resolution', 'Resolution scale') +
    input('shadows', 'Shadows') +
    input('optics', 'Post-processing') +
    '</details>' +
    section('Impacts', {
      intensity: 'Impact intensity',
      shake: 'Camera shake',
      hitstop: 'Hit-stop',
      particles: 'Particle density',
      flashes: 'Impact flashes',
      effects: 'Screen effects',
      bloom: 'Bloom intensity',
      float: 'Floating rewards',
    }) +
    '</div><div>' +
    section('Audio', {
      sound: 'Sound',
      master: 'Master',
      machinery: 'Machinery',
      impacts: 'Impacts',
      ambient: 'Environment',
      ui: 'Interface',
      special: 'Special effects',
    }) +
    section('Camera & interface', {
      director: 'Watch director',
      angle: 'Fixed angle',
      reduced: 'Reduced motion',
      recommend: 'Show best return',
      compact: 'Compact interface',
      notify: 'Notifications',
      notation: 'Number notation',
    }) +
    '</div></div><details><summary>Keyboard shortcuts</summary><p>Space · Strike &nbsp; F · Overdrive &nbsp; C · Watch / Clean &nbsp; V · Next angle &nbsp; Esc · Close / Normal &nbsp; R · Reset camera &nbsp; O · Orbit &nbsp; I · Inspect &nbsp; M · Sound &nbsp; S · Save &nbsp; 1–5 · Switch chamber</p></details>' +
    '<div class="saveTools"><button id="full">Fullscreen</button> <button id="saveNow">Save now</button> <button id="backups">Backups</button></div><p id="saved">Last save · ' +
    new Date(s.stamp).toLocaleString() +
    ' · Autosaves every 3 seconds</p>' +
    '<div class="actions"><button id="export">Export</button><button id="import">Import</button><input id="file" type="file" accept=".json" hidden><button class="danger" id="reset">Reset</button><button class="primary" id="close">Done</button></div><p id="error" class="danger"></p>'
  const quality = dialog.querySelector('#quality'),
    custom = dialog.querySelector('#custom')
  custom.open = o.quality === 'CUSTOM'
  for (const el of dialog.querySelectorAll('.settingGrid input,.settingGrid select')) {
    const key = el.id.replace(/^set-/, '')
    el.oninput = () => {
      o[key] = el.type === 'checkbox' ? el.checked : typeof o[key] === 'number' ? +el.value : el.value
      if (custom.contains(el)) quality.value = o.quality = 'CUSTOM'
      if (key === 'quality') {
        custom.open = o.quality === 'CUSTOM'
        dialog.querySelector('#set-battery').checked = o.battery = o.quality === 'BATTERY'
      }
      if (key === 'battery' && !o.battery && o.quality === 'BATTERY') quality.value = o.quality = 'BALANCED'
      if (key === 'angle') dialog.querySelector('#set-director').value = o.director = 'Fixed'
      ui.setting(key)
    }
  }
}
