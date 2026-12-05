import { describe, expect, it } from 'vitest'
import { LOOP_BARS, buildProgression, chordMidiNotes } from './harmony.js'

describe('harmony', () => {
  it('builds an eight-bar minor i–IV–v loop', () => {
    const progression = buildProgression(9, 'minor')
    expect(progression).toHaveLength(LOOP_BARS)
    expect(progression.map((bar) => bar.degree)).toEqual(['i', 'IV', 'v', 'i', 'i', 'IV', 'v', 'i'])
    expect(progression.map((bar) => bar.rootPc)).toEqual([9, 2, 4, 9, 9, 2, 4, 9])
    expect(progression[0].intervals).toEqual([0, 3, 7, 10])
    expect(progression[1].intervals).toEqual([0, 4, 7, 10])
  })

  it('builds an eight-bar major I–IV–V loop', () => {
    const progression = buildProgression(9, 'major')
    expect(progression.map((bar) => bar.degree)).toEqual(['I', 'IV', 'V', 'I', 'I', 'IV', 'V', 'I'])
    expect(progression.map((bar) => bar.rootPc)).toEqual([9, 2, 4, 9, 9, 2, 4, 9])
    expect(progression[0].intervals).toEqual([0, 4, 7])
  })

  it('transposes with the tonic', () => {
    const progression = buildProgression(0, 'minor')
    expect(progression[0].rootPc).toBe(0)
    expect(progression[2].rootPc).toBe(7)
  })

  it('voices chords as MIDI notes', () => {
    expect(chordMidiNotes(9, [0, 3, 7], 48)).toEqual([57, 60, 64])
  })
})
