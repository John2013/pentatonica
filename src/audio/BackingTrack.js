import { mod12, midiToFrequency } from '../music/pitch.js'
import { buildProgression, chordMidiNotes } from './harmony.js'
import { nextTransportState } from './transport.js'

const STEPS_PER_BAR = 16
const STEPS_PER_LOOP = STEPS_PER_BAR * 8
const STEP_DIVISION = 4 // 16th notes
const LOOKAHEAD = 0.12
const TICK_MS = 25
const MASTER_GAIN = 0.9

export function isWebAudioSupported() {
  return typeof window !== 'undefined' && Boolean(window.AudioContext || window.webkitAudioContext)
}

function clampBpm(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return 90
  return Math.min(240, Math.max(40, Math.round(numeric)))
}

export class BackingTrack {
  constructor(options = {}) {
    this.tonicPc = mod12(options.tonicPc ?? 9)
    this.flavor = options.flavor ?? 'minor'
    this.bpm = clampBpm(options.bpm ?? 90)
    this.status = 'idle'
    this.step = 0
    this.nextStepTime = 0
    this.timer = null
    this.ctx = null
    this.master = null
    this.noiseBuffer = null
    this.onStateChange = options.onStateChange ?? (() => {})
    this.audioContextFactory = options.audioContextFactory ?? null
    this.progression = buildProgression(this.tonicPc, this.flavor)
  }

  stepDuration() {
    return 60 / this.bpm / STEP_DIVISION
  }

  ensureContext() {
    if (this.ctx) return this.ctx
    if (this.audioContextFactory) {
      this.ctx = this.audioContextFactory()
    } else if (isWebAudioSupported()) {
      const Context = window.AudioContext || window.webkitAudioContext
      this.ctx = new Context()
    } else {
      throw new Error('Web Audio API не поддерживается в этом браузере')
    }
    this.master = this.ctx.createGain()
    this.master.gain.value = MASTER_GAIN
    this.master.connect(this.ctx.destination)
    this.noiseBuffer = this.createNoiseBuffer()
    return this.ctx
  }

  createNoiseBuffer() {
    const length = Math.floor(this.ctx.sampleRate)
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1
    return buffer
  }

  setKey(tonicPc, flavor) {
    this.tonicPc = mod12(tonicPc)
    if (flavor === 'minor' || flavor === 'major') this.flavor = flavor
    this.progression = buildProgression(this.tonicPc, this.flavor)
  }

  setBpm(bpm) {
    this.bpm = clampBpm(bpm)
  }

  setState(status) {
    if (this.status === status) return
    this.status = status
    this.onStateChange(status)
  }

  async play() {
    this.ensureContext()
    if (this.ctx.state === 'suspended') await this.ctx.resume()
    const now = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setValueAtTime(MASTER_GAIN, now)
    this.nextStepTime = now + 0.06
    this.setState(nextTransportState(this.status, 'play'))
    this.startScheduler()
  }

  pause() {
    this.stopScheduler()
    if (this.ctx) {
      const now = this.ctx.currentTime
      this.master.gain.cancelScheduledValues(now)
      this.master.gain.setValueAtTime(this.master.gain.value, now)
      this.master.gain.linearRampToValueAtTime(0.0001, now + 0.04)
    }
    this.setState(nextTransportState(this.status, 'pause'))
  }

  stop() {
    this.stopScheduler()
    if (this.ctx) {
      const now = this.ctx.currentTime
      this.master.gain.cancelScheduledValues(now)
      this.master.gain.setValueAtTime(0, now)
    }
    this.step = 0
    this.setState('idle')
  }

  destroy() {
    this.stopScheduler()
    if (this.ctx && typeof this.ctx.close === 'function') {
      Promise.resolve(this.ctx.close()).catch(() => {})
    }
    this.ctx = null
    this.master = null
    this.noiseBuffer = null
  }

  startScheduler() {
    if (this.timer) return
    this.timer = setInterval(() => this.tick(), TICK_MS)
    this.tick()
  }

  stopScheduler() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }

  tick() {
    if (!this.ctx || this.status !== 'playing') return
    const horizon = this.ctx.currentTime + LOOKAHEAD
    let guard = 0
    while (this.nextStepTime < horizon && guard < 64) {
      this.scheduleStep(this.step, this.nextStepTime)
      this.nextStepTime += this.stepDuration()
      this.step = (this.step + 1) % STEPS_PER_LOOP
      guard += 1
    }
  }

  scheduleStep(step, time) {
    const bar = Math.floor(step / STEPS_PER_BAR) % 8
    const inBar = step % STEPS_PER_BAR
    const chord = this.progression[bar]
    if (!chord) return

    if (inBar % 2 === 0) this.playHat(time, inBar === 14 ? 0.06 : 0.03, inBar === 14)
    if (inBar === 0 || inBar === 8) this.playKick(time)
    if (inBar === 4 || inBar === 12) this.playSnare(time)
    if (inBar === 0 || inBar === 8) this.playBass(chord, time, this.stepDuration() * 3)
    if (inBar === 0 || inBar === 8 || inBar === 10) {
      this.playChord(chord, time, this.stepDuration() * (inBar === 10 ? 1.2 : 1.8))
    }
  }

  playTone(midi, time, duration, options = {}) {
    const { type = 'triangle', gain = 0.07, filterFreq = 2400, detune = 0 } = options
    const osc = this.ctx.createOscillator()
    const filter = this.ctx.createBiquadFilter()
    const envelope = this.ctx.createGain()
    const attack = 0.01
    const release = Math.min(0.08, duration * 0.4)

    osc.type = type
    osc.frequency.value = midiToFrequency(midi)
    osc.detune.value = detune
    filter.type = 'lowpass'
    filter.frequency.value = filterFreq
    filter.Q.value = 0.7
    envelope.gain.setValueAtTime(0.0001, time)
    envelope.gain.linearRampToValueAtTime(gain, time + attack)
    envelope.gain.setValueAtTime(gain, Math.max(time + attack, time + duration - release))
    envelope.gain.linearRampToValueAtTime(0.0001, time + duration)

    osc.connect(filter)
    filter.connect(envelope)
    envelope.connect(this.master)
    osc.start(time)
    osc.stop(time + duration + 0.03)
  }

  playChord(chord, time, duration) {
    const notes = chordMidiNotes(chord.rootPc, chord.intervals, 52)
    notes.forEach((midi, index) => {
      this.playTone(midi, time + index * 0.012, duration, {
        type: 'triangle',
        gain: 0.055,
        filterFreq: 2200,
        detune: index % 2 === 0 ? -4 : 4
      })
    })
  }

  playBass(chord, time, duration) {
    const rootMidi = 36 + mod12(chord.rootPc)
    this.playTone(rootMidi, time, duration, { type: 'sawtooth', gain: 0.11, filterFreq: 520 })
    this.playTone(rootMidi - 12, time, duration, { type: 'sine', gain: 0.08, filterFreq: 300 })
  }

  playKick(time) {
    const osc = this.ctx.createOscillator()
    const envelope = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(140, time)
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.12)
    envelope.gain.setValueAtTime(0.5, time)
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.16)
    osc.connect(envelope)
    envelope.connect(this.master)
    osc.start(time)
    osc.stop(time + 0.18)
  }

  playSnare(time) {
    const source = this.ctx.createBufferSource()
    const filter = this.ctx.createBiquadFilter()
    const envelope = this.ctx.createGain()
    source.buffer = this.noiseBuffer
    filter.type = 'bandpass'
    filter.frequency.value = 1800
    filter.Q.value = 0.8
    envelope.gain.setValueAtTime(0.22, time)
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.16)
    source.connect(filter)
    filter.connect(envelope)
    envelope.connect(this.master)
    source.start(time)
    source.stop(time + 0.18)
  }

  playHat(time, gain, open) {
    const source = this.ctx.createBufferSource()
    const filter = this.ctx.createBiquadFilter()
    const envelope = this.ctx.createGain()
    const length = open ? 0.18 : 0.05
    source.buffer = this.noiseBuffer
    filter.type = 'highpass'
    filter.frequency.value = 7000
    envelope.gain.setValueAtTime(gain, time)
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + length)
    source.connect(filter)
    filter.connect(envelope)
    envelope.connect(this.master)
    source.start(time)
    source.stop(time + length + 0.02)
  }
}
