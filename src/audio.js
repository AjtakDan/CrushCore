import { response } from './response.js'
// Each rig has a starting pitch, decay, noise band and oscillator colour.
const voices = [
  [98, 0.26, 1640, 'sine'],
  [159, 0.14, 2170, 'triangle'],
  [58, 0.37, 590, 'sine'],
  [305, 0.13, 3900, 'sawtooth'],
  [229, 0.12, 2710, 'square'],
  [84, 0.17, 1070, 'sawtooth'],
  [43, 0.5, 680, 'sine'],
  [720, 0.17, 5600, 'triangle'],
  [136, 0.29, 820, 'sawtooth'],
  [416, 0.31, 1210, 'sine'],
  [891, 0.24, 4200, 'triangle'],
  [39, 0.61, 375, 'sine'],
  [321, 0.18, 4680, 'sawtooth'],
  [153, 0.09, 3030, 'square'],
  [652, 0.35, 5100, 'sine'],
  [65, 0.53, 891, 'triangle'],
  [384, 0.25, 2640, 'triangle'],
  [47, 0.72, 278, 'sine'],
]
export class AudioEngine {
  constructor(opts) {
    this.settings = opts
    this.voices = 0
    this.last = Array(voices.length).fill(-1)
    this.loops = []
  }
  start() {
    if (!this.settings.sound) return
    if (this.c) {
      if (this.c.state === 'suspended') this.c.resume()
      return
    }
    const c = (this.c = new AudioContext()),
      comp = c.createDynamicsCompressor()
    comp.threshold.value = -16
    comp.ratio.value = 7
    comp.connect(c.destination)
    // An isolated monitor tap lets an offline MediaRecorder inspect the mix.
    if (DEV) {
      this.capture = c.createMediaStreamDestination()
      comp.connect(this.capture)
    }
    this.master = c.createGain()
    this.master.connect(comp)
    for (const name of ['ui', 'machinery', 'ambient', 'impacts', 'special']) {
      this[name] = c.createGain()
      this[name].connect(this.master)
    }
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const air = c.createBufferSource(),
      duct = c.createBiquadFilter(),
      airGain = c.createGain()
    air.buffer = this.noise
    air.loop = true
    duct.type = 'lowpass'
    this.duct = duct
    duct.frequency.value = 560
    airGain.gain.value = 0.083
    air.connect(duct).connect(airGain).connect(this.ambient)
    air.start()
    this.update(this.settings)
    this.drones = []
    for (let f of [55, 82.48, 110.12, 164.81, 220.33]) {
      const o = c.createOscillator(),
        v = c.createGain(),
        lfo = c.createOscillator(),
        mod = c.createGain()
      this.drones.push({ o, f })
      o.frequency.value = f
      v.gain.value = 0.049
      lfo.frequency.value = 0.024 + Math.random() * 0.09
      mod.gain.value = 0.039
      lfo.connect(mod).connect(v.gain)
      o.connect(v).connect(this.ambient)
      o.start()
      lfo.start()
    }
    for (const i of [0, 2, 3, 4, 5, 7, 11, 12, 14, 17]) {
      const o = c.createOscillator(),
        v = c.createGain(),
        filter = c.createBiquadFilter()
      o.type = i === 11 ? 'sine' : 'sawtooth'
      o.frequency.value = voices[i][0] * 0.63
      filter.frequency.value = i === 3 ? 1640 : 318
      v.gain.value = 0
      o.connect(filter).connect(v).connect(this.machinery)
      o.start()
      this.loops.push({ o, v, i })
    }
  }
  update(settings) {
    this.settings = settings
    if (!this.c) return
    for (const name of ['master', 'ui', 'machinery', 'ambient', 'impacts', 'special'])
      this[name].gain.setTargetAtTime(settings.sound ? settings[name] : 0, this.c.currentTime, 0.028)
  }
  motors(p) {
    if (!this.c) return
    const room = this.room || 0
    this.duct.frequency.setTargetAtTime([560, 334, 1460, 917, 243][room], this.c.currentTime, 0.64)
    this.drones.forEach(({ o, f }, i) =>
      o.frequency.setTargetAtTime(
        f * [1, 0.748, 1.49, 1.249, 0.5][room] * (i % 2 && room === 4 ? 1.5 : 1),
        this.c.currentTime,
        0.48,
      ),
    )
    for (const { o, v, i } of this.loops) {
      const f = p.hz[i]
      v.gain.setTargetAtTime(Math.min(0.031, f * 0.0035), this.c.currentTime, 0.24)
      o.frequency.setTargetAtTime(
        voices[i][0] * (this.hot ? 0.69 : 1) * (0.45 + Math.min(f, 20) * 0.023),
        this.c.currentTime,
        0.31,
      )
    }
  }
  note(f, duration, amp, type = 'sine', end = f, delay = 0, bus = 'machinery') {
    if (
      !this.c ||
      !this.settings.sound ||
      this.voices >= (bus === 'machinery' ? 20 : bus === 'impacts' ? 32 : 40)
    )
      return
    if (bus === 'impacts')
      amp *= this.settings.intensity === 'Subtle' ? 0.63 : this.settings.intensity === 'Cinematic' ? 1.2 : 1
    const c = this.c,
      t = c.currentTime + delay,
      v = c.createGain(),
      noise = type === 'noise'
    const src = noise ? c.createBufferSource() : c.createOscillator()
    if (noise) {
      src.buffer = this.noise
      const filter = c.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = f
      filter.Q.value = 0.82
      if (end !== f) filter.frequency.exponentialRampToValueAtTime(end, t + duration)
      src.connect(filter).connect(v)
    } else {
      src.type = type
      src.frequency.setValueAtTime(f, t)
      src.frequency.exponentialRampToValueAtTime(end, t + duration)
      src.connect(v)
    }
    v.gain.setValueAtTime(0.0001, t)
    v.gain.exponentialRampToValueAtTime(amp, t + 0.005)
    v.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    if ((bus === 'machinery' || bus === 'impacts') && this.pan) {
      const pan = c.createStereoPanner()
      pan.pan.value = this.pan
      v.connect(pan).connect(this[bus])
    } else v.connect(this[bus])
    src.start(t)
    src.stop(t + duration + 0.01)
    this.voices++
    src.onended = () => {
      src.disconnect()
      v.disconnect()
      this.voices--
    }
  }
  action(big = false) {
    this.note(210, 0.085, 0.16, 'triangle', 66, 0.018, 'ui')
    this.note(552, 0.138, 0.14, 'sine', 713, 0, 'ui')
    if (big)
      for (let j = 0; j < 3; j++)
        this.note([440, 660, 880][j], 0.34, 0.145, 'sine', [440, 660, 880][j], 0.055 * j, 'ui')
  }
  signal(name) {
    if (name === 'ignite' || name === 'rebuild') {
      this.note(192, 0.7, 0.31, 'sine', 36, 0, 'special')
      this.note(710, 0.26, 0.18, 'noise', 128, 0.06, 'special')
      for (let j = 0; j < 3; j++)
        this.note(117 * 2 ** j, 0.46, 0.115, 'triangle', 147 * 2 ** j, j * 0.115, 'special')
    } else if (name === 'vent' || name === 'chamber') {
      this.note(2200, 0.68, 0.17, 'noise', 433, 0, 'special')
      this.note(97, 0.51, 0.19, 'sine', 42, 0.083, 'special')
    } else {
      const f = { research: 587, rare: 932, permanent: 349, achievement: 466, automation: 440 }[name] || 392
      for (let j = 0; j < 3; j++)
        this.note(f * [1, 1.5, 2][j], 0.24, 0.088, 'sine', f * [1, 1.5, 2][j], 0.062 * j, 'ui')
    }
  }
  prepare(e) {
    if (!this.c || this.c.currentTime < (this.prepared || 0) || ![0, 2, 6, 15, 17].includes(e.i)) return
    this.prepared = this.c.currentTime + 0.209
    this.note(328, e.i === 2 ? 0.29 : 0.11, 0.095, 'noise', 1780)
    if (e.i === 15 || e.i === 17) this.note(76, 0.19, 0.09, 'triangle', 326)
  }
  bounce(b, speed) {
    this.pan = Math.max(-0.84, Math.min(0.84, b.o.position.x * 0.42))
    const f = b.profile.pitch * (0.71 + Math.random() * 0.38),
      v = Math.min(0.071, 0.011 * speed)
    this.note(f, 0.169, v, b.profile.glass ? 'sine' : 'triangle', f * 0.85, 0, 'impacts')
    this.note(1492, 0.086, v * 0.86, 'noise', 682, 0.018, 'impacts')
    this.pan = 0
  }
  hit(e, m, hz) {
    if (!this.c || !this.settings.sound || this.c.state !== 'running') return
    const i = e.i,
      now = this.c.currentTime,
      big = e.count
    if (
      !big &&
      (now - this.last[i] < (hz > 6 ? 0.27 : 0.12) || now < (this.blockUntil || 0) || this.voices > 17)
    )
      return
    this.last[i] = now
    this.blockUntil = now + (big ? 0.187 : 0.046)
    this.pan = Math.max(-0.77, Math.min(0.77, (e.point?.x || 0) * 0.59))
    const [f, d, h, type] = voices[i],
      r = 0.94 + Math.random() * 0.12
    const p = response(m, this.variant, i === 14),
      pitch = p.pitch * r
    const volume = big ? 0.31 : e.critical ? 0.226 : 0.181 / Math.max(1, Math.sqrt(hz * 0.31))
    const play = (f, d, a, t = 'sine', end = f, delay = 0) => this.note(f, d, a, t, end, delay, 'impacts')
    if (big || i <= 2 || i === 6 || i === 15) {
      play(1460, 0.044, 0.18, 'noise', 383)
      play(103, 0.35, 0.178, 'sine', 36)
      this.note(478, 0.092, 0.057, 'triangle', 173, 0.217)
    }
    play(f * r * 1.52, d, volume * (type === 'sine' ? 1 : 0.42), type, f * 0.53)
    play(h * r, d * 0.76, volume * 1.13, 'noise', h * 0.43)
    play(
      pitch,
      0.17 + 0.18 * p.brittle,
      volume * 0.42,
      m.kind === 'stone' ? 'noise' : 'sine',
      pitch * 0.93,
      0.009,
    )
    if (big) {
      play(71, 0.52, 0.267, 'sine', 27, 0.021)
      const gravel = m.kind === 'stone'
      for (let j = 0; j < 5; j++) {
        const partial = pitch * (1 + j * 0.29)
        play(
          partial,
          0.14 + p.brittle * 0.18,
          0.083,
          gravel ? 'noise' : p.glass ? 'sine' : 'triangle',
          partial * (gravel ? 0.52 : 0.973),
          0.043 + j * 0.033 + Math.random() * 0.021,
        )
      }
      play(527, 0.47, 0.12, 'noise', 121, 0.24)
    }
    if (i === 2 || i === 0) this.note(2977, 0.25, 0.063, 'noise', 250, 0.094)
    this.pan = 0
  }
}
