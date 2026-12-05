import { beforeEach, describe, expect, it } from 'vitest'
import {
  BPM_MAX,
  BPM_MIN,
  parseBpmInput,
  resetTrainer,
  setBpm,
  setFlavor,
  setJazzNotes,
  setTonic,
  setTrack,
  setTransport,
  state
} from './trainer.js'

describe('trainer store', () => {
  beforeEach(() => resetTrainer())

  it('starts with sensible defaults', () => {
    expect(state.tonic).toBe(9)
    expect(state.flavor).toBe('minor')
    expect(state.track).toBe('blues')
    expect(state.bpm).toBe(90)
    expect(state.jazzNotes).toBe(false)
    expect(state.transport).toBe('idle')
  })

  it('selects tonic by pitch class and wraps values', () => {
    setTonic(0)
    expect(state.tonic).toBe(0)
    setTonic(13)
    expect(state.tonic).toBe(1)
    setTonic(-1)
    expect(state.tonic).toBe(11)
  })

  it('selects one flavor and ignores unknown flavors', () => {
    setFlavor('major')
    expect(state.flavor).toBe('major')
    setFlavor('dorian')
    expect(state.flavor).toBe('major')
  })

  it('keeps BPM within the supported range', () => {
    setBpm(120)
    expect(state.bpm).toBe(120)
    setBpm(10)
    expect(state.bpm).toBe(BPM_MIN)
    setBpm(999)
    expect(state.bpm).toBe(BPM_MAX)
    expect(setBpm('nope')).toBe(false)
    expect(state.bpm).toBe(BPM_MAX)
  })

  it('parses and validates tempo input', () => {
    expect(parseBpmInput('120')).toEqual({ ok: true, value: 120 })
    expect(parseBpmInput('40').ok).toBe(true)
    expect(parseBpmInput('240').ok).toBe(true)
    expect(parseBpmInput('39')).toEqual({
      ok: false,
      error: `Допустимый диапазон: ${BPM_MIN}–${BPM_MAX} BPM`
    })
    expect(parseBpmInput('241').ok).toBe(false)
    expect(parseBpmInput('abc').ok).toBe(false)
    expect(parseBpmInput('').ok).toBe(false)
  })

  it('selects a backing track and ignores unknown ids', () => {
    setTrack('jazz')
    expect(state.track).toBe('jazz')
    setTrack('nope')
    expect(state.track).toBe('jazz')
  })

  it('toggles jazz notes', () => {
    setJazzNotes(true)
    expect(state.jazzNotes).toBe(true)
    setJazzNotes(0)
    expect(state.jazzNotes).toBe(false)
  })

  it('tracks transport state', () => {
    setTransport('playing')
    expect(state.transport).toBe('playing')
    setTransport('paused')
    expect(state.transport).toBe('paused')
    setTransport('bogus')
    expect(state.transport).toBe('paused')
  })
})
