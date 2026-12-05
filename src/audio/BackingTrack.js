import { mod12, midiToFrequency } from '../music/pitch.js'
import { chordMidiNotes } from './harmony.js'
import { DEFAULT_TRACK, buildTrackProgression, trackPreset } from './tracks.js'
import { nextTransportState } from './transport.js'

const STEPS_PER_BAR = 16
const STEP_DIVISION = 4 // 16th notes
const LOOKAHEAD = 0.12
const TICK_MS = 25
const MASTER_GAIN = 0.75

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
    this.track = options.track ?? DEFAULT_TRACK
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
    this.progression = buildTrackProgression(this.track, this.tonicPc, this.flavor)
  }

  stepDuration() {
    return 60 / this.bpm / STEP_DIVISION
  }

  loopSteps() {
    const bars = this.progression.length || 1
    return bars * STEPS_PER_BAR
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

  rebuildProgression() {
    this.progression = buildTrackProgression(this.track, this.tonicPc, this.flavor)
  }

  setKey(tonicPc, flavor) {
    this.tonicPc = mod12(tonicPc)
    if (flavor === 'minor' || flavor === 'major') this.flavor = flavor
    this.rebuildProgression()
  }

  setTrack(trackId) {
    const preset = trackPreset(trackId)
    this.track = preset.id
    this.rebuildProgression()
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
    const loop = this.loopSteps()
    const swing = trackPreset(this.track).swing
    let guard = 0
    while (this.nextStepTime < horizon && guard < 64) {
      // Swing delays the second eighth of each beat by a third of a 16th.
      const swingOffset = swing && this.step % 4 === 2 ? this.stepDuration() / 3 : 0
      this.scheduleStep(this.step, this.nextStepTime + swingOffset)
      this.nextStepTime += this.stepDuration()
      this.step = (this.step + 1) % loop
      guard += 1
    }
  }

  scheduleStep(step, time) {
    const preset = trackPreset(this.track)
    const barIndex = Math.floor(step / STEPS_PER_BAR) % this.progression.length
    const inBar = step % STEPS_PER_BAR
    const barChord = this.progression[barIndex]
    if (!barChord) return

    // A bar may change chord at its midpoint.
    const chord = inBar >= 8 && barChord.second ? barChord.second : barChord
    const stepDuration = this.stepDuration()
    const filling = preset.fillEvery > 0 && (barIndex + 1) % preset.fillEvery === 0

    if (preset.hatEvery > 0 && inBar % preset.hatEvery === 0) {
      const open = preset.openHat === inBar
      this.playHat(time, open ? 0.05 : 0.025, open)
    }
    if (preset.kick.includes(inBar)) this.playKick(time)
    if (preset.snare.includes(inBar)) this.playSnare(time)
    if (preset.ghostSnare.includes(inBar)) this.playSnare(time, 0.08)

    const bassIndex = preset.bass.indexOf(inBar)
    if (bassIndex >= 0) {
      const interval = preset.bassIntervals?.[bassIndex] ?? 0
      this.playBass(chord, time, stepDuration * preset.bassLength, preset.bassBase, interval)
    }
    if (preset.chords.includes(inBar)) {
      this.playChord(chord, time, stepDuration * preset.chordLength, preset.chordBase)
    }

    // A single soft pickup at the end of a phrase.
    if (filling && inBar === 15) this.playSnare(time, 0.12)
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

  playChord(chord, time, duration, baseMidi = 52) {
    const notes = chordMidiNotes(chord.rootPc, chord.intervals, baseMidi).slice(0, 4)
    notes.forEach((midi, index) => {
      this.playTone(midi, time + index * 0.01, duration, {
        type: 'triangle',
        gain: 0.042,
        filterFreq: 1500
      })
    })
  }

  playBass(chord, time, duration, baseMidi = 36, interval = 0) {
    const rootMidi = baseMidi + mod12(chord.rootPc + interval)
    this.playTone(rootMidi, time, duration, { type: 'sine', gain: 0.12, filterFreq: 420 })
    this.playTone(rootMidi - 12, time, duration, { type: 'triangle', gain: 0.05, filterFreq: 240 })
  }

  playKick(time) {
    const osc = this.ctx.createOscillator()
    const envelope = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(140, time)
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.12)
    envelope.gain.setValueAtTime(0.4, time)
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.16)
    osc.connect(envelope)
    envelope.connect(this.master)
    osc.start(time)
    osc.stop(time + 0.18)
  }

  playSnare(time, gain = 0.18) {
    const source = this.ctx.createBufferSource()
    const filter = this.ctx.createBiquadFilter()
    const envelope = this.ctx.createGain()
    source.buffer = this.noiseBuffer
    filter.type = 'bandpass'
    filter.frequency.value = 1800
    filter.Q.value = 0.8
    envelope.gain.setValueAtTime(gain, time)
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
