import { describe, expect, it } from 'vitest'
import { BOX_PALETTE } from './fretboard.js'
import { FALLBACK_NOTE_FILL, gradientId, gradientPairs, markerFillFor } from './boxColors.js'

describe('box colors', () => {
  it('maps a single box to its palette color', () => {
    BOX_PALETTE.forEach((color, index) => {
      expect(markerFillFor([index])).toBe(color)
    })
  })

  it('maps two boxes to a stable gradient reference', () => {
    expect(markerFillFor([0, 1])).toBe('url(#box-grad-0-1)')
    expect(markerFillFor([3, 4])).toBe('url(#box-grad-3-4)')
    expect(markerFillFor([4, 0])).toBe('url(#box-grad-0-4)')
  })

  it('normalizes gradient ids regardless of order', () => {
    expect(gradientId(4, 0)).toBe('box-grad-0-4')
    expect(gradientId(0, 4)).toBe('box-grad-0-4')
  })

  it('falls back when no box is assigned', () => {
    expect(markerFillFor([])).toBe(FALLBACK_NOTE_FILL)
    expect(markerFillFor(null)).toBe(FALLBACK_NOTE_FILL)
  })

  it('exposes all ten gradient pairs for the five boxes', () => {
    const pairs = gradientPairs()
    expect(pairs).toHaveLength(10)
    expect(pairs.map((pair) => pair.id)).toContain('box-grad-0-4')
  })
})
