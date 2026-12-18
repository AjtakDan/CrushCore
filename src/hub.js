import { chambers, research, achievements, perks, shards, rebuildGate } from './progress.js'
import { machines } from './config.js'
import { materials } from './materials.js'
import { Catalog } from './catalog.js'

const pages = {
  chambers: 'Chambers',
  research: 'Research',
  automation: 'Automation',
  collection: 'Encyclopedia',
  awards: 'Achievements',
  rebuild: 'Core Rebuild',
}
const count = (a) => a.filter(Boolean).length
const item = (name, value) => '<div class="stat"><span>' + name + '</span><b>' + value + '</b></div>'
const meter = (n, total) =>
  '<div class="meter"><i style="width:' + Math.min(100, (n / total) * 100) + '%"></i></div>'
const num = (n) => String(n).padStart(2, '0')
const chip = (page, text) => '<button data-page="' + page + '">' + text + '</button>'
export function hubLinks(s, tab) {
  const links =
    tab === 1
      ? chip('research', 'Research · <b id="miniRP">' + s.rp + ' RP</b>') + chip('automation', 'Automation')
      : tab === 2
        ? chip('collection', 'Material encyclopedia')
        : Object.entries(pages)
            .map(([k, t]) => chip(k, t))
            .join('')
  return '<div class="hubLinks">' + links + '</div>'
}

const canStudy = (s, node) => node.requires.every((j) => s.tech[j])
const branches = [...new Set(research.map((n) => n.branch))]

export class Hub {
  constructor(ui, helpers) {
    Object.assign(this, helpers)
    this.ui = ui
    this.game = ui.game
    this.el = this.$('hub')
    this.catalog = new Catalog(this)
    this.el.innerHTML =
      '<div class="pages">' +
      Object.entries(pages)
        .map(([k, t]) => chip(k, t))
        .join('') +
      '<button id="leaveHub" title="Close · Esc" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z"/></svg></button></div><div id="hubPage"></div>'
    this.body = this.$('hubPage')
    this.el.addEventListener('click', (e) => {
      const b = e.target.closest('button')
      if (!b) return
      const d = b.dataset
      if (b.id === 'leaveHub') this.el.close()
      if (d.page) this.open(d.page)
      if (d.room) ui.chamber(+d.room)
      if (d.tech) {
        if (this.page !== 'research') this.open('research')
        this.focusNode(+d.tech, true)
      }
      if (d.perk && this.game.perk(+d.perk)) {
        this.transact('permanent')
        this.rebuild()
      }
      if (d.entry) this.catalog.inspect(+d.entry)
    })
    this.el.onclose = () => {
      this.page = null
    }
  }
  transact(event) {
    this.ui.feedback?.(event)
    this.ui.change()
  }
  open(page) {
    this.ui.hide()
    this.page = page
    this.check = 0
    for (const b of this.el.querySelectorAll('.pages [data-page]'))
      b.setAttribute('aria-pressed', b.dataset.page === page)
    this.body.className = 'page-' + page
    this.body.replaceChildren()
    if (page === 'collection') this.catalog.open(this.body)
    else this[page]()
    if (!this.el.open) this.el.showModal()
    this.el
      .querySelector('.pages [aria-pressed="true"]')
      .scrollIntoView({ block: 'nearest', inline: 'nearest' })
    this.refresh()
  }
  top(title, desc, number = '') {
    return (
      '<div class="hubTitle"><div><h2>' +
      title +
      '</h2><p>' +
      desc +
      '</p></div><b id="summary">' +
      number +
      '</b></div>'
    )
  }
  refresh() {
    const { s, p } = this.game,
      $ = this.$
    if ($('miniRP') && $('miniRP').textContent !== s.rp + ' RP') $('miniRP').textContent = s.rp + ' RP'
    if (!this.el.open || performance.now() < this.check) return
    this.check = performance.now() + 500
    switch (this.page) {
      case 'research':
        if (s.rp !== this.points) this.focusNode(this.node)
        break
      case 'chambers':
        if (s.open !== this.unlocked || this.roomKey !== p.stock.join() + !!s.special.left) this.chambers()
        for (const { i } of chambers) {
          if (i < s.open) $('income' + i).textContent = this.money(p.background[i]) + '/s'
        }
        $('summary').textContent = this.money(p.income) + '/s'
        break
      case 'automation':
        $('balance').textContent = this.money(s.cash)
        $('reserved').textContent = this.money(s.cash * s.rules.reserve)
        $('lastBuy').textContent = s.rules.last || 'No purchases yet'
        $('buyCount').textContent = this.format(s.rules.count)
        break
      case 'awards':
        this.awardProgress()
        break
      case 'rebuild':
        if (this.running !== !!s.special.left || (this.offer !== shards(s) && !$('confirmCore')))
          this.rebuild()
        break
    }
  }
  chambers() {
    const { s, p } = this.game
    this.unlocked = s.open
    this.roomKey = p.stock.join() + !!s.special.left
    this.body.innerHTML =
      this.top(
        'Production chambers',
        s.special.left
          ? 'Special run in progress. Switching resumes after completion.'
          : 'Every unlocked chamber earns in parallel. Use keys 1–5 to change views.',
        this.money(p.income) + '/s',
      ) +
      '<div class="roomList scroll">' +
      chambers
        .map((c) => {
          const i = c.i,
            active = i === s.chamber,
            open = i < s.open
          const thumb = materials[open ? p.stock[i] : [3, 11, 15, 21, 24][i]]
          return (
            '<button class="room ' +
            (active ? 'active' : '') +
            '" data-room="' +
            i +
            '"' +
            (!open || (s.special.left && i !== s.chamber) ? ' disabled' : '') +
            '>' +
            '<span class="index">' +
            num(i + 1) +
            '</span><img alt="" src="' +
            this.ui.render.icons[machines.length + thumb.i] +
            '">' +
            '<span><strong>' +
            c.name +
            '</strong><small>' +
            (open ? thumb.title + ' · ' : '') +
            c.info +
            '</small></span>' +
            '<span class="roomRate"><b id="income' +
            i +
            '">' +
            (open ? this.money(p.background[i]) + '/s' : this.format(c.gate) + ' power') +
            '</b>' +
            '<small>' +
            (open ? (active ? 'In view' : 'Background') : 'Locked') +
            '</small></span>' +
            (open ? '<kbd>' + (i + 1) + '</kbd>' : this.icon('lock')) +
            '</button>'
          )
        })
        .join('') +
      '</div><div class="hubFooter"><span>Power <b>' +
      this.format(p.rating) +
      '</b></span><span>' +
      s.open +
      ' / ' +
      chambers.length +
      ' chambers online</span></div>'
  }
  research() {
    const s = this.game.s
    this.body.innerHTML =
      this.top(
        'Technology tree',
        'Earn RP from production, discoveries and milestones. Research survives every rebuild.',
      ) +
      '<div class="tree"><div id="branches" class="scroll">' +
      branches
        .map((branch, j) => {
          return (
            '<button data-branch="' +
            j +
            '">' +
            this.icon(['options', 'cube', 'up', 'bolt', 'recycle', 'lab'][j]) +
            '<span><strong>' +
            branch +
            '</strong><small></small></span></button>'
          )
        })
        .join('') +
      '</div><div class="diagram scroll"><div id="nodes"></div></div></div><div class="hubFooter" id="researchInfo"></div>'
    for (const b of this.body.querySelectorAll('[data-branch]'))
      b.onclick = () => {
        const list = research.filter((n) => n.branch === branches[+b.dataset.branch])
        this.focusNode(list.find((n) => !s.tech[n.i] && canStudy(s, n))?.i ?? list[0].i, true)
      }
    this.branch = null
    this.focusNode(this.node ?? research.find((n) => !s.tech[n.i] && canStudy(s, n))?.i ?? 0)
  }
  focusNode(i, reveal = false) {
    const s = this.game.s,
      $ = this.$,
      n = research[i]
    this.node = i
    this.points = s.rp
    $('summary').innerHTML =
      s.rp + ' RP<small>' + count(s.tech) + ' / ' + research.length + ' complete</small>'
    for (const b of $('branches').children) {
      const name = branches[+b.dataset.branch],
        list = research.filter((t) => t.branch === name)
      const active = list.filter((t) => s.tech[t.i]).length,
        ready = list.filter((t) => !s.tech[t.i] && canStudy(s, t) && t.cost <= s.rp).length
      b.setAttribute('aria-pressed', name === n.branch)
      b.querySelector('small').innerHTML =
        active + ' / ' + list.length + (ready ? ' · <b class="good">' + ready + ' available</b>' : '')
    }
    const list = research.filter((t) => t.branch === n.branch)
    if (this.branch !== n.branch) {
      this.branch = n.branch
      // The six trees share one fork, two independent lanes and a capstone.
      // Wires start and end at grid centers, behind the node backgrounds.
      const cols = [1, 2, 2, 3, 3, 4, 5],
        rows = ['1/3', 1, 2, 1, 2, '1/3', '1/3']
      const links = [
        'M8 50H18.5V25H29',
        'M8 50H18.5V75H29',
        'M29 25H50',
        'M29 75H50',
        'M50 25H60.5V50H71',
        'M50 75H60.5V50H71',
        'M71 50H92',
      ]
      const wires = links
        .map((path, j) => '<path d="' + path + '" data-from="' + [0, 0, 1, 2, 3, 4, 5][j] + '"/>')
        .join('')
      $('nodes').innerHTML =
        '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
        wires +
        '</svg>' +
        '<svg class="portrait" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g transform="matrix(0 1 1 0 0 0)">' +
        wires +
        '</g></svg>' +
        list
          .map(
            (t, j) =>
              '<button data-tech="' +
              t.i +
              '" style="--column:' +
              cols[j] +
              ';--lane:' +
              rows[j] +
              '" id="node' +
              t.i +
              '"><span></span><strong>' +
              t.name +
              '</strong><small></small></button>',
          )
          .join('')
    }
    for (const wire of $('nodes').querySelectorAll('path[data-from]'))
      wire.classList.toggle('conducting', s.tech[list[+wire.dataset.from].i])
    for (const [j, t] of list.entries()) {
      const button = $('node' + t.i),
        done = s.tech[t.i],
        ready = canStudy(s, t)
      button.className = done ? 'studied' : !ready ? 'blocked' : s.rp >= t.cost ? 'canBuy' : 'pending'
      button.setAttribute('aria-pressed', i === t.i)
      button.firstChild.innerHTML = done ? this.icon('check') : ready ? num(j + 1) : this.icon('lock')
      button.lastChild.textContent = done ? 'Active' : t.cost + ' RP'
    }
    const requirements = n.requires
      .map(
        (j) =>
          '<button data-tech="' +
          j +
          '" class="' +
          (s.tech[j] ? 'good' : '') +
          '">' +
          research[j].name +
          '</button>',
      )
      .join(' + ')
    const done = s.tech[i],
      ready = canStudy(s, n),
      canBuy = ready && !done && s.rp >= n.cost
    $('researchInfo').innerHTML =
      '<div><strong>' +
      n.name +
      '</strong><p>' +
      n.info +
      '</p><small>' +
      (requirements ? 'Requires ' + requirements : 'No prerequisites') +
      '</small></div><button id="researchBuy" ' +
      (canBuy ? 'class="primary"' : 'disabled') +
      '>' +
      (done
        ? 'Researched'
        : !ready
          ? 'Locked'
          : !canBuy
            ? 'Need ' + (n.cost - s.rp) + ' RP'
            : 'Research · ' + n.cost + ' RP') +
      '</button>'
    $('researchBuy').onclick = () => {
      if (this.game.research(i)) {
        this.focusNode(i)
        $('node' + i).focus({ preventScroll: true })
        this.transact('research')
      }
    }
    if (reveal) {
      $('node' + i).scrollIntoView({ block: 'nearest', inline: 'nearest' })
      $('branches')
        .querySelector('[aria-pressed=true]')
        .scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }
  automation() {
    const s = this.game.s,
      rules = s.rules,
      $ = this.$
    const row = (k, i, title, desc, control) =>
      '<div class="policy"><div><strong>' +
      title +
      '</strong><small>' +
      desc +
      '</small></div>' +
      (s.tech[i]
        ? control ||
          '<input aria-label="' +
            title +
            '" type="checkbox" data-rule="' +
            k +
            '" ' +
            (rules[k] ? 'checked' : '') +
            '>'
        : '<button data-tech="' + i + '">' + this.icon('lock') + research[i].name + '</button>') +
      '</div>'
    this.body.innerHTML =
      this.top(
        'Automation',
        'Rules use cash and run while you are away. Research points and Core Shards stay under manual control.',
      ) +
      '<div class="split scroll"><div class="policyList">' +
      row('machines', 14, 'Machines', 'Install equipment and add levels.') +
      row('upgrades', 15, 'Upgrades', 'Improve output with workshop upgrades.') +
      row(
        'parts',
        16,
        'Overdrive equipment',
        'Fit additional components, including automatic activation.',
      ) +
      row(
        'reserve',
        17,
        'Spending reserve',
        'Protect a share of available cash.',
        '<span class="reserve"><output id="portion">' +
          Math.round(rules.reserve * 100) +
          '%</output><input data-rule="reserve" type="range" min="0" max="0.9" step="0.05" value="' +
          rules.reserve +
          '" aria-label="Spending reserve"></span>',
      ) +
      row(
        'strategy',
        18,
        'Priority',
        'Discovery uses automatic material selection.',
        '<select data-rule="strategy" aria-label="Priority">' +
          ['balanced', 'income', 'discovery']
            .map(
              (k, j) =>
                '<option value="' +
                k +
                '" ' +
                (k === rules.strategy ? 'selected' : '') +
                '>' +
                ['Balanced', 'Max income', 'Discovery'][j] +
                '</option>',
            )
            .join('') +
          '</select>',
      ) +
      '</div><div class="ledger"><h3>Purchase activity</h3>' +
      item('Cash', '<span id="balance"></span>') +
      item('Reserve', '<span id="reserved"></span>') +
      item('Orders', '<span id="buyCount"></span>') +
      item('Last order', '<span id="lastBuy"></span>') +
      item('Automatic Overdrive', s.drive.parts[5] || s.tech[27] ? 'Enabled' : 'Requires activation kit') +
      '<label>Auto-select material<input id="autoRule" type="checkbox" ' +
      (s.auto ? 'checked' : '') +
      '></label>' +
      '<button data-tech="14">Automation research</button></div></div>'
    const apply = () => {
      this.game.refresh()
      this.check = 0
      this.transact('automation')
    }
    $('autoRule').onchange = (e) => {
      s.auto = e.target.checked
      apply()
    }
    for (const el of this.body.querySelectorAll('[data-rule]')) {
      const key = el.dataset.rule
      if (key === 'reserve')
        el.oninput = () => {
          $('portion').textContent = Math.round(+el.value * 100) + '%'
        }
      el.onchange = () => {
        rules[key] = el.type === 'checkbox' ? el.checked : key === 'reserve' ? +el.value : el.value
        if (key === 'strategy' && el.value === 'discovery') $('autoRule').checked = s.auto = true
        apply()
      }
    }
    this.check = 0
  }
  awards() {
    const s = this.game.s
    const groups = ['All', 'Objectives', 'Earned', ...new Set(achievements.map((a) => a.category))]
    this.body.innerHTML =
      this.top(
        'Achievements',
        'Track progress across rebuilds. Objectives show your closest unfinished milestones.',
      ) +
      '<div class="filters">' +
      groups.map((g, i) => '<button data-filter="' + i + '">' + g + '</button>').join('') +
      '</div><div id="awardList" class="scroll"></div>'
    const filter = (i) => {
      this.awardFilter = i
      const list = this.$('awardList')
      this.awardsShown = achievements.filter(
        (a) =>
          i === 0 ||
          (i === 1 && !a.hidden && !s.achievements[a.i]) ||
          (i === 2 && s.achievements[a.i]) ||
          a.category === groups[i],
      )
      if (i === 1)
        this.awardsShown = this.awardsShown
          .sort((a, b) => b.current(s) / b.goal - a.current(s) / a.goal)
          .slice(0, 5)
      list.innerHTML =
        this.awardsShown.map((a) => '<div class="award" id="award' + a.i + '"></div>').join('') ||
        '<p>No achievements here yet.</p>'
      list.scrollTop = 0
      for (const b of this.body.querySelectorAll('[data-filter]'))
        b.setAttribute('aria-pressed', i === +b.dataset.filter)
      this.awardProgress()
    }
    for (const b of this.body.querySelectorAll('[data-filter]')) b.onclick = () => filter(+b.dataset.filter)
    filter(this.awardFilter ?? 0)
  }
  awardProgress() {
    const s = this.game.s
    this.$('summary').textContent = count(s.achievements) + ' / ' + achievements.length
    for (const a of this.awardsShown) {
      const done = s.achievements[a.i],
        secret = a.hidden && !done,
        el = this.$('award' + a.i)
      const current = secret ? 0 : done ? a.goal : Math.min(a.goal, +a.current(s))
      if (el.dataset.progress === current + ':' + done) continue
      el.dataset.progress = current + ':' + done
      el.classList.toggle('earned', done)
      el.innerHTML =
        this.icon(secret ? 'lock' : done ? 'up' : 'cube') +
        '<div><strong>' +
        (secret ? 'Hidden achievement' : a.name) +
        '</strong><small>' +
        (secret ? 'Keep producing to reveal this milestone.' : a.info) +
        '</small></div>' +
        '<div>' +
        (secret ? 'Undiscovered' : done ? 'Earned' : this.format(current) + ' / ' + this.format(a.goal)) +
        (secret ? '' : meter(current, a.goal)) +
        '</div><b>' +
        (secret ? '' : a.reward || '') +
        '</b>'
    }
  }
  rebuild() {
    const { s } = this.game,
      $ = this.$,
      grant = shards(s)
    this.running = !!s.special.left
    this.offer = grant
    const current = Math.min(100, 10 * s.rebuilds),
      next = Math.min(100, current + 10)
    const previous = $('perks')?.scrollTop || 0
    this.body.innerHTML =
      this.top(
        'Core Rebuild',
        'Trade this production run for a permanent advantage. You can continue playing without rebuilding.',
        s.shards + ' Core Shards',
      ) +
      '<div class="split scroll"><section class="rebuildOffer"><h3>Next rebuild</h3><div class="offer">+' +
      grant +
      ' Core Shards</div>' +
      item('Run peak', this.format(s.runPeak) + ' / ' + this.format(rebuildGate)) +
      meter(s.runPeak, rebuildGate) +
      item('Permanent DPS', '+' + current + '% → +' + next + '%') +
      item('Rebuilds', s.rebuilds) +
      '<h3>Reset</h3><p>Cash, machine levels, workshop upgrades, charge, active target, combo, run power and history. Start with ' +
      this.money(250 * s.perks[0]) +
      ' and Impact Hammer level ' +
      (s.perks[6] ? 10 : 1) +
      '. All other machines return to 0.</p>' +
      '<h3>Keep</h3><p>Research, currencies, permanent upgrades, Overdrive equipment, achievements, lifetime records, materials, variants, appearances, preferences and rules. All ' +
      s.open +
      ' open chambers stay unlocked. You restart in the Workshop. Discovered materials remain catalogued and require current machine power to process.</p>' +
      '<button id="reviewCore" class="primary" ' +
      (!grant || s.special.left ? 'disabled' : '') +
      '>' +
      (s.special.left
        ? 'Special run in progress'
        : grant
          ? 'Review rebuild'
          : 'Requires ' + this.format(rebuildGate) + ' power') +
      '</button></section>' +
      '<section id="perks"><h3>Permanent upgrades</h3>' +
      perks
        .map(
          (x) =>
            '<button class="perk" data-perk="' +
            x.i +
            '" ' +
            (s.perks[x.i] >= x.max || s.shards < x.cost ? 'disabled' : '') +
            '><span><strong>' +
            x.name +
            ' · ' +
            s.perks[x.i] +
            '/' +
            x.max +
            '</strong><small>' +
            x.info +
            '</small></span><b>' +
            (s.perks[x.i] >= x.max ? 'MAX' : x.cost + ' shards') +
            '</b></button>',
        )
        .join('') +
      '</section></div>'
    $('perks').scrollTop = previous
    $('reviewCore').onclick = () => {
      if (!grant || grant !== shards(s)) return this.rebuild()
      $('reviewCore').outerHTML =
        '<div id="confirmCore"><p>A recovery save will be created before rebuilding.</p><button id="cancelCore">Cancel</button> <button class="primary" id="doCore">Confirm · +' +
        grant +
        ' shards</button></div>'
      $('cancelCore').onclick = () => this.rebuild()
      $('cancelCore').focus()
      $('doCore').onclick = () => {
        if (this.game.s !== s || grant !== shards(s)) return this.rebuild()
        if (!this.ui.rebuild()) {
          $('confirmCore').querySelector('p').textContent =
            'Rebuild unavailable. Check your save backups and try again.'
          return
        }
        this.el.close()
        this.ui.toast('Core rebuilt · +' + grant + ' Core Shards')
      }
    }
  }
}
