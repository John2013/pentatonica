import { describe, expect, it } from 'vitest'
import { PENTATONIC, degreeForPitchClass, scalePitchClasses } from './scales.js'

describe('scales', () => {
  it('defines minor and major pentatonic intervals and degrees', () => {
    expect(PENTATONIC.minor.intervals).toEqual([0, 3, 5, 7, 10])
    expect(PENTATONIC.minor.degrees).toEqual(['1', 'b3', '4', '5', 'b7'])
    expect(PENTATONIC.major.intervals).toEqual([0, 2, 4, 7, 9])
    expect(PENTATONIC.major.degrees).toEqual(['1', '2', '3', '5', '6'])
  })

  it('builds A minor pentatonic pitch classes', () => {
    expect(scalePitchClasses(9, 'minor').sort((a, b) => a - b)).toEqual([0, 2, 4, 7, 9])
  })

  it('builds A major pentatonic pitch classes', () => {
    expect(scalePitchClasses(9, 'major').sort((a, b) => a - b)).toEqual([1, 4, 6, 9, 11])
  })

  it('labels degrees for each interval', () => {
    expect(degreeForPitchClass(9, 9, 'minor')).toBe('1')
    expect(degreeForPitchClass(9, 0, 'minor')).toBe('b3')
    expect(degreeForPitchClass(9, 2, 'minor')).toBe('4')
    expect(degreeForPitchClass(9, 4, 'minor')).toBe('5')
    expect(degreeForPitchClass(9, 7, 'minor')).toBe('b7')
    expect(degreeForPitchClass(9, 4, 'major')).toBe('5')
    expect(degreeForPitchClass(9, 6, 'major')).toBe('6')
  })

  it('labels jazz (blue) notes outside the pentatonic', () => {
    expect(degreeForPitchClass(9, 3, 'minor')).toBe('b5')
    expect(degreeForPitchClass(9, 0, 'major')).toBe('b3')
  })
})
