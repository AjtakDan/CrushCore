import * as T from 'three'
import { materials } from './materials.js'
import { response } from './response.js'
import { variants } from './production.js'
import { machines } from './config.js'
import { sample } from './fracture.js'
import { lighting } from './workshop.js'

// Stock IDs are permanent across releases. Display both the tool recommendation
// and actual simulation values so the player can compare unfamiliar samples.
const notes = [
  'Soft stock for commissioning the line. The piston stamps a shallow cup into the upper face.',
  'A pale mineral billet. Powder escapes through fine seams before the corners crumble.',
  'A dense aggregate casting. Early chips give way to a powdery structural collapse.',
  'A conductive billet. Cutting exposes bright metal along the edges of the groove.',
  'A cylindrical casting with a tough skin. Heavy slugs slide away from the contact point.',
  'An inspection sphere under tension. Branching fractures release thin, ringing shards.',
  'A cast transmission gear. The teeth detach with the outer sections as the hub fails.',
  'A polished structural blank. The hard surface resists compression and sheds hot swarf.',
  'A conductive slug. A bright ring marks the impact before the cylinder starts to fold.',
  'Dense, compliant bullion. The press spreads the sides before the seams give way.',
  'A braced transport case. The plated skin travels with the metal beneath it.',
  'A hard, dense rotor. Abrasion sends sparks across the bed while the teeth resist the cut.',
  'Dark volcanic glass. The reflective skin splits into sharp glossy fragments.',
  'A piezoelectric crystal blank. The fracture network spreads along the facets.',
  'A blue optical blank with high resistance. A resonant strike breaks its polished facets apart.',
  'A precision cutting gem. The rigid facets resist indentation, then release a spray of bright chips.',
  'Stacked reinforcement sheets. The binder fractures while individual bands peel away.',
  'An irregular hot inclusion. Mineral dust and glowing chips scatter from the same impact.',
  'A brittle bearing blank. Small surface flaws propagate across the smooth wall.',
  'A grown optical component. Resonance releases angular, fast-bouncing shards.',
  'Thermally charged glass. A bright interior shines through the first openings.',
  'An armored alloy housing. The heavy fragments slide briefly before settling.',
  'A violet resonator. Small impacts spread bright fault lines beneath the surface.',
  'An experimental containment vessel. A failed casing exposes an energetic interior.',
  'A magnetic containment assembly. Fragments turn back toward its collapsing center.',
  'An irregular quarry sample. Long seams divide the rock into coarse blocks.',
  'A prestressed optical panel. The surface rapidly breaks into small, reflective pieces.',
  'Steel-reinforced cast stock. Surface aggregate crumbles away to expose a second layer.',
  'A reflective plating blank. Contact creates narrow grooves and dense streams of sparks.',
  'A precious catalyst rotor. Its weight limits the rebound of large sections.',
  'A red laser resonator. The polished facets separate into bright angular splinters.',
  'A slender green optical sample. Brittle tips fracture before the center gives way.',
  'A hot basalt shell around a glowing pocket. Heavy fragments leave a short mineral cloud.',
  'A frozen sample with a colder center. Vapor hangs above a bed of fine, sliding crystals.',
  'A laminated aerospace housing. Shear through the outer plates to expose the inner alloy.',
  'A dark cutting insert. Near-rigid planes split into sharp, high-rebound fragments.',
  'A furnace capsule. Its outer shell gives way to bright droplets and dense, soft debris.',
  'A laminated field conductor. Its metallic layers tear away from a charged center.',
  'A high-density experimental sphere. Most of the mass collapses close to the impact.',
  'A field-stabilized core. Its shell buckles inward around a luminous inclusion.',
  'Armored recovery contract. Peel away the face plates to release the valuable contents.',
  'Mineral recovery contract. A thick outer rind conceals a bed of violet crystals.',
  'Reactor decommissioning contract. Breach the containment bands to reach the active core.',
]
const categories = {
  metal: 'Metal',
  stone: 'Mineral',
  crystal: 'Crystal',
  glass: 'Glass',
  hot: 'Thermal',
  field: 'Exotic',
}
const pct = (x) => Math.round(x * 100) + '%'
const known = (s, m) =>
  m.i <= s.found || s.collection[m.i] > 0 || !!s.records[m.i].date || m.i === s.material
const metric = (name, value) => '<div class="stat"><span>' + name + '</span><b>' + value + '</b></div>'

// One lazy inspection renderer. Its single drawing buffer is redrawn only on
// entry, selection or rotation, and never invokes the production simulation.
class Inspection {
  constructor() {
    this.scene = new T.Scene()
    this.cam = new T.OrthographicCamera(-1.85, 1.85, 1.85, -1.85, 0.1, 30)
    this.cam.position.z = 8
    this.renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
    this.renderer.toneMapping = T.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.13
    this.renderer.setSize(520, 520, false)
    const lights = lighting(this.scene, this.renderer)
    this.scene.environmentIntensity = 1.23
    lights.amber.intensity = 2.2
    lights.heat.intensity = 2
    const canvas = this.renderer.domElement
    canvas.tabIndex = 0
    canvas.setAttribute('aria-label', '3D sample. Drag or use arrow keys to rotate.')
    const rotate = (x, y) => {
      this.part.rotation.y += x
      this.part.rotation.x += y
      this.renderer.render(this.scene, this.cam)
    }
    let pointer
    canvas.onpointerdown = (e) => {
      pointer = [e.clientX, e.clientY]
      canvas.setPointerCapture(e.pointerId)
    }
    canvas.onlostpointercapture = () => {
      pointer = null
    }
    canvas.onpointermove = (e) => {
      if (!pointer || !canvas.hasPointerCapture(e.pointerId)) return
      rotate((e.clientX - pointer[0]) * 0.015, (e.clientY - pointer[1]) * 0.015)
      pointer = [e.clientX, e.clientY]
    }
    canvas.onkeydown = (e) => {
      if (!e.key.startsWith('Arrow')) return
      e.preventDefault()
      rotate(
        e.key === 'ArrowLeft' ? -0.18 : e.key === 'ArrowRight' ? 0.18 : 0,
        e.key === 'ArrowDown' ? 0.18 : e.key === 'ArrowUp' ? -0.18 : 0,
      )
    }
  }
  show(host, m) {
    if (this.part) {
      this.scene.remove(this.part)
      // Only the stock shell is unique. Its external fittings use the shared
      // material and geometry caches also used by the workshop.
      this.part.children[0].geometry.dispose()
      this.part.children[0].material.dispose()
    }
    this.part = sample(m)
    this.part.rotation.set(0.34, 0.62, 0)
    this.scene.add(this.part)
    const bounds = new T.Box3().setFromObject(this.part).getSize(new T.Vector3())
    this.cam.zoom = Math.min(1.34, 3.04 / Math.max(bounds.x, bounds.y))
    this.cam.updateProjectionMatrix()
    host.replaceChildren(this.renderer.domElement)
    this.renderer.render(this.scene, this.cam)
  }
}

export class Catalog {
  constructor(hub) {
    this.h = hub
  }
  open(body) {
    const { $, game, icon } = this.h,
      s = game.s
    const found = materials.filter((m) => known(s, m)).length
    const filters = ['All', 'Discovered', 'Locked', 'Layered', 'Contracts', ...Object.values(categories)]
    body.innerHTML =
      this.h.top(
        'Material encyclopedia',
        'Explore stock, fracture properties and recovery records.',
        pct(found / materials.length) + '<small>' + found + ' / ' + materials.length + ' found</small>',
      ) +
      '<div class="catalog"><div class="shelf"><div class="search"><input id="query" type="search" aria-label="Search materials" placeholder="Search materials"><select id="category" aria-label="Filter materials">' +
      filters.map((f) => '<option>' + f + '</option>').join('') +
      '</select></div><div id="entries" class="scroll"></div></div><div class="scroll" id="sample"></div></div>'
    const filter = () => {
      const str = $('query').value.toLowerCase().trim(),
        group = $('category').value
      const matches = materials.filter(
        (m) =>
          m.title.toLowerCase().includes(str) &&
          (group === 'All' ||
            group === categories[m.kind] ||
            (group === 'Layered' && m.inner) ||
            (group === 'Contracts' && m.special) ||
            (group === 'Discovered' && known(s, m)) ||
            (group === 'Locked' && !known(s, m))),
      )
      $('entries').innerHTML =
        matches
          .map((m) => {
            const found = known(s, m)
            return (
              '<button data-entry="' +
              m.i +
              '" class="' +
              (found ? '' : 'silhouette') +
              '"><img alt="" src="' +
              this.h.ui.render.icons[machines.length + m.i] +
              '"><span>' +
              m.title +
              '<small>' +
              (m.special ? 'Contract' : categories[m.kind]) +
              (m.inner ? ' · Layered' : '') +
              '</small></span>' +
              (found ? '' : icon('lock')) +
              '</button>'
            )
          })
          .join('') || '<p>No matching materials.</p>'
      if (matches.length)
        this.inspect(matches.some((m) => m.i === this.selected) ? this.selected : matches[0].i, true)
      else $('sample').innerHTML = '<p>Try a different search or category.</p>'
    }
    $('query').oninput = $('category').onchange = filter
    this.selected = s.material
    filter()
  }
  inspect(i, reveal = false) {
    this.selected = i
    const { $, game, money, format, time } = this.h,
      s = game.s,
      m = materials[i],
      r = s.records[i],
      el = $('sample')
    const discovered = known(s, m)
    for (const b of $('entries').children) {
      b.setAttribute('aria-pressed', +b.dataset.entry === i)
      if (reveal && +b.dataset.entry === i) b.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
    el.scrollTop = 0
    const header =
      '<div class="sampleHeader"><div id="model" class="' +
      (discovered ? '' : 'silhouette') +
      '"><img alt="" src="' +
      this.h.ui.render.icons[machines.length + i] +
      '"></div>' +
      '<div><small>' +
      categories[m.kind] +
      (m.special ? ' · Contract' : '') +
      (m.inner ? ' · Layered' : '') +
      '</small><h2>' +
      m.title +
      '</h2>'
    if (!discovered) {
      el.innerHTML =
        header +
        '<p>Requires ' +
        format(m.gate) +
        ' power' +
        (m.special ? ' and a special production run' : '') +
        '.</p></div></div>'
      return
    }
    const p = response(m)
    const rigs = m.inner
      ? [16, m.metal ? 15 : 9]
      : m.metal
        ? [8, 15]
        : m.brittle
          ? [9, m.kind === 'stone' ? 12 : 13]
          : [11, 17]
    const date = r.date ? new Date(r.date).toLocaleDateString() : '—'
    el.innerHTML =
      header +
      '<p>' +
      notes[i] +
      '</p><p id="rotateHint" hidden>Drag to rotate</p></div></div>' +
      '<div class="sampleStats"><section><h3>Properties</h3>' +
      metric('Durability', format(m.hp)) +
      metric('Base $ / damage', format(m.value)) +
      metric('Hardness', m.hard + '×') +
      metric('Brittleness', pct(p.brittle)) +
      metric('Plasticity', pct(p.plastic)) +
      '</section><section><h3>Lifetime</h3>' +
      metric('Discovered', date) +
      metric('Destroyed', format(s.collection[i])) +
      metric('Income', money(r.earned)) +
      metric('Best break', money(r.best)) +
      metric(
        'Fastest (est.)',
        r.fastest
          ? r.fastest < 1
            ? Math.max(0.001, r.fastest * 1000).toPrecision(3) + ' ms'
            : time(r.fastest)
          : '—',
      ) +
      '</section></div><h3>Recommended machines</h3><p>' +
      rigs.map((j) => machines[j].name).join(' · ') +
      '</p>' +
      '<h3>Variants · ' +
      r.variants.filter(Boolean).length +
      ' / ' +
      variants.length +
      '</h3><div class="variantLog">' +
      variants
        .map(
          ([name, desc], j) =>
            '<span class="' +
            (r.variants[j] ? 'good' : '') +
            '">' +
            name +
            ' · ' +
            format(r.variants[j]) +
            '<small>' +
            desc +
            '</small></span>',
        )
        .join('') +
      '</div>'
    try {
      this.preview ??= new Inspection()
      this.preview.show($('model'), m)
      $('rotateHint').hidden = false
    } catch (error) {
      // If the device cannot allocate an additional context, retain the
      // original thumbnail without touching the live renderer.
      console.warn('3D sample unavailable', error)
    }
  }
}
