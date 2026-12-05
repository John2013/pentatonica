import { describe, expect, it } from 'vitest'
import { TRACKS, TRACK_OPTIONS, buildTrackProgression, trackPreset } from './tracks.js'

describe('backing track presets', () => {
  it('offers five selectable styles', () => {
    expect(TRACK_OPTIONS.map((option) => option.id)).toEqual([
      'blues',
      'rock',
      'pop',
      'funk',
      'jazz'
    ])
    for (const option of TRACK_OPTIONS) {
      expect(option.label).toBeTruthy()
      expect(option.description).toBeTruthy()
    }
  })

  it('builds a 12-bar blues with a quick change and turnaround', () => {
    const progression = buildTrackProgression('blues', 9, 'minor')
    expect(progression).toHaveLength(12)
    expect(progression[0].rootPc).toBe(9) // I
    expect(progression[1].rootPc).toBe(2) // quick change to IV
    expect(progression[4].rootPc).toBe(2) // IV
    expect(progression[8].rootPc).toBe(4) // V
    expect(progression[11].second.rootPc).toBe(2) // turnaround IV
    expect(progression[0].intervals).toEqual([0, 3, 7, 10])
  })

  it('uses dominant sevenths for a major blues', () => {
    const progression = buildTrackProgression('blues', 9, 'major')
    expect(progression[0].intervals).toEqual([0, 4, 7, 10])
  })

  it('builds a sparse 8-bar power-chord rock loop', () => {
    const progression = buildTrackProgression('rock', 9, 'minor')
    expect(progression).toHaveLength(8)
    expect(progression[1].rootPc).toBe(5) // bVI of A
    expect(progression[0].intervals).toEqual([0, 7, 12])
    expect(progression.every((item) => item.second === null)).toBe(true)
  })

  it('builds an 8-bar pop progression without half-bar changes', () => {
    const progression = buildTrackProgression('pop', 9, 'major')
    expect(progression).toHaveLength(8)
    expect(progression.slice(0, 4).map((item) => item.rootPc)).toEqual([9, 4, 6, 2])
    expect(progression.every((item) => item.second === null)).toBe(true)
  })

  it('builds an 8-bar funk vamp with ninths', () => {
    const progression = buildTrackProgression('funk', 9, 'minor')
    expect(progression).toHaveLength(8)
    expect(progression[0].intervals).toEqual([0, 3, 7, 10, 14])
    expect(progression.every((item) => item.second === null)).toBe(true)
  })

  it('builds an 8-bar jazz ii–V–I', () => {
    const progression = buildTrackProgression('jazz', 9, 'major')
    expect(progression).toHaveLength(8)
    expect(progression.slice(0, 4).map((item) => item.quality)).toEqual([
      'm7',
      '7',
      'maj7',
      'maj7'
    ])
    expect(progression.every((item) => item.second === null)).toBe(true)
  })

  it('swings only the blues and jazz tracks', () => {
    expect(TRACKS.blues.swing).toBe(true)
    expect(TRACKS.jazz.swing).toBe(true)
    expect(TRACKS.rock.swing).toBe(false)
    expect(TRACKS.pop.swing).toBe(false)
    expect(TRACKS.funk.swing).toBe(false)
  })

  it('gives every preset fills and a bass interval for each bass step', () => {
    for (const preset of Object.values(TRACKS)) {
      expect(preset.fillEvery).toBeGreaterThan(0)
      expect(preset.bassIntervals).toHaveLength(preset.bass.length)
    }
  })

  it('falls back to blues for an unknown track', () => {
    expect(trackPreset('nope')).toBe(TRACKS.blues)
  })
})
