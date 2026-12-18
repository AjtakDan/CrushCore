import { encode, validate, key, status, slots, copies, save } from './save.js'
import { fresh } from './economy.js'

export function download(raw, name = 'CrushCore') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
  a.download = name + '-' + Date.now() + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export async function importFile(file) {
  if (!file || file.size > 2e6) throw Error('Invalid size')
  return validate(await file.text())
}
export function recover(dialog, blocked = false, onRestore = () => {}) {
  const abort = (e) => e.preventDefault()
  const labels = [
    'Previous save',
    'Older save',
    'Oldest autosave',
    'Before Core Rebuild',
    'Before import',
    'Version 2 original',
    'Version 1 original',
    'Archived save',
  ]
  dialog.classList.remove('preferences')
  dialog.innerHTML =
    '<h2>' +
    (blocked ? 'Save recovery' : 'Local backups') +
    '</h2><p>' +
    (blocked
      ? 'The current save is missing, incompatible or damaged. No data has been replaced. Select a verified backup, import a file, or download the original before starting over.'
      : 'Restore a verified copy. Restoring replaces the current game.') +
    '</p><div id="copies"></div><p id="recoveryError" class="danger"></p><div class="actions"></div>'
  const actions = dialog.querySelector('.actions'),
    msg = dialog.querySelector('#recoveryError')
  if (blocked) dialog.addEventListener('cancel', abort)
  const add = (name, action, where = actions) => {
    const b = document.createElement('button')
    b.textContent = name
    b.onclick = action
    where.append(b)
    return b
  }
  const restore = (s) => {
    if (!confirm('Replace the current position with this copy?')) return
    if (save(s, true, Date.now(), blocked)) {
      onRestore()
      location.reload()
    } else msg.textContent = status.error
  }
  for (const c of copies()) {
    const s = c.state
    const row = document.createElement('label')
    row.textContent =
      labels[slots.indexOf(c.name)] +
      ' · ' +
      new Date(s.stamp).toLocaleString() +
      ' · Hammer ' +
      s.levels[0]
    add('Restore', () => restore(s), row)
    dialog.querySelector('#copies').append(row)
  }
  const file = document.createElement('input')
  file.type = 'file'
  file.accept = '.json'
  file.onchange = async () => {
    try {
      restore(await importFile(file.files[0]))
    } catch {
      msg.textContent = 'Incompatible or damaged save file.'
    }
  }
  add('Import', () => file.click())
  add('Download original', () => {
    try {
      const data = localStorage.getItem(key)
      if (data != null) download(data, 'CrushCore-original')
      else msg.textContent = 'No primary save found.'
    } catch {
      msg.textContent = 'Storage access unavailable.'
    }
  })
  if (blocked) {
    add('New game', () => restore(fresh())).className = 'danger'
    add('Retry', () => location.reload())
  } else add('Cancel', () => dialog.close()).className = 'primary'
  if (!dialog.open) dialog.showModal()
}
