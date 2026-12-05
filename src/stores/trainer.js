import { reactive } from 'vue'
import { DEFAULT_TRACK, TRACKS } from '../audio/tracks.js'
import { mod12 } from '../music/pitch.js'
import { FLAVORS } from '../music/scales.js'

export const BPM_MIN = 40
export const BPM_MAX = 240

export const TRANSPORT_STATES = ['idle', 'playing', 'paused']

export const state = reactive({
  tonic: 9,
  flavor: 'minor',
  track: DEFAULT_TRACK,
  bpm: 90,
  jazzNotes: false,
  transport: 'idle',
  bpmError: ''
})

export function setTonic(pc) {
  const value = Number(pc)
  if (Number.isFinite(value)) state.tonic = mod12(value)
}

export function setFlavor(flavor) {
  if (FLAVORS.includes(flavor)) state.flavor = flavor
}

export function setBpm(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return false
  state.bpm = Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(numeric)))
  return true
}

export function parseBpmInput(raw) {
  const trimmed = String(raw ?? '').trim()
  const numeric = Number(trimmed)
  if (trimmed === '' || !Number.isFinite(numeric)) {
    return { ok: false, error: `Допустимый диапазон: ${BPM_MIN}–${BPM_MAX} BPM` }
  }
  if (numeric < BPM_MIN || numeric > BPM_MAX) {
    return { ok: false, error: `Допустимый диапазон: ${BPM_MIN}–${BPM_MAX} BPM` }
  }
  return { ok: true, value: Math.round(numeric) }
}

export function setTrack(trackId) {
  if (Object.prototype.hasOwnProperty.call(TRACKS, trackId)) state.track = trackId
}

export function setJazzNotes(value) {
  state.jazzNotes = Boolean(value)
}

export function setTransport(status) {
  if (TRANSPORT_STATES.includes(status)) state.transport = status
}

export function resetTrainer() {
  state.tonic = 9
  state.flavor = 'minor'
  state.track = DEFAULT_TRACK
  state.bpm = 90
  state.jazzNotes = false
  state.transport = 'idle'
  state.bpmError = ''
}
