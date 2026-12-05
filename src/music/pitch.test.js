import { describe, expect, it } from 'vitest'
import {
  TONIC_OPTIONS,
  midiToFrequency,
  mod12,
  noteName,
  preferFlats
} from './pitch.js'

describe('pitch', () => {
  it('wraps values into 0..11', () => {
    expect(mod12(12)).toBe(0)
    expect(mod12(-1)).toBe(11)
    expect(mod12(25)).toBe(1)
  })

  it('spells note names in sharp and flat systems', () => {
    expect(noteName(9, false)).toBe('A')
    expect(noteName(10, false)).toBe('A#')
    expect(noteName(10, true)).toBe('Bb')
    expect(noteName(6, true)).toBe('Gb')
  })

  it('exposes twelve tonic options with unique pitch classes', () => {
    expect(TONIC_OPTIONS).toHaveLength(12)
    const pcs = TONIC_OPTIONS.map((option) => option.pc).sort((a, b) => a - b)
    expect(pcs).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  })

  it('prefers flats for flat keys and sharps for sharp keys', () => {
    expect(preferFlats(7, 'minor')).toBe(true) // G minor -> Bb
    expect(preferFlats(3, 'minor')).toBe(true) // Eb minor
    expect(preferFlats(9, 'minor')).toBe(false) // A minor
    expect(preferFlats(6, 'minor')).toBe(false) // F# minor
    expect(preferFlats(5, 'major')).toBe(true) // F major
    expect(preferFlats(10, 'major')).toBe(true) // Bb major
    expect(preferFlats(4, 'major')).toBe(false) // E major
  })

  it('converts MIDI to frequency', () => {
    expect(midiToFrequency(69)).toBeCloseTo(440, 5)
    expect(midiToFrequency(81)).toBeCloseTo(880, 5)
  })
})
