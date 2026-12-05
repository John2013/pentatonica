import { describe, expect, it } from 'vitest'
import {
  DEFAULT_MIN_FRET_WIDTH,
  centerForFret,
  computeFretGeometry,
  leftEdgeForFret,
  rawFretWidths,
  rightEdgeForFret
} from './fretGeometry.js'

const SEMITONE = 2 ** (1 / 12)

describe('fretGeometry', () => {
  it('produces decreasing fret widths', () => {
    const widths = rawFretWidths(17)
    expect(widths).toHaveLength(17)
    for (let i = 1; i < widths.length; i += 1) {
      expect(widths[i]).toBeLessThan(widths[i - 1])
    }
  })

  it('keeps 12-TET ratios between adjacent frets', () => {
    const geometry = computeFretGeometry({ fretCount: 17 })
    const widths = geometry.spaces.map((space) => space.width)
    for (let i = 0; i < widths.length - 1; i += 1) {
      expect(widths[i] / widths[i + 1]).toBeCloseTo(SEMITONE, 6)
    }
  })

  it('never shrinks a fret below the minimum width', () => {
    const geometry = computeFretGeometry({ fretCount: 17, minFretWidth: DEFAULT_MIN_FRET_WIDTH })
    expect(geometry.minWidth).toBeGreaterThanOrEqual(DEFAULT_MIN_FRET_WIDTH)
  })

  it('stretches proportionally when width is available', () => {
    const geometry = computeFretGeometry({
      fretCount: 17,
      minFretWidth: DEFAULT_MIN_FRET_WIDTH,
      availableWidth: 2000
    })
    expect(geometry.stretched).toBe(true)
    expect(geometry.needsScroll).toBe(false)
    expect(geometry.totalWidth).toBeCloseTo(2000, 5)
    const widths = geometry.spaces.map((space) => space.width)
    for (let i = 0; i < widths.length - 1; i += 1) {
      expect(widths[i] / widths[i + 1]).toBeCloseTo(SEMITONE, 6)
    }
  })

  it('flags scrolling when the minimum width does not fit', () => {
    const geometry = computeFretGeometry({
      fretCount: 17,
      minFretWidth: DEFAULT_MIN_FRET_WIDTH,
      availableWidth: 200
    })
    expect(geometry.needsScroll).toBe(true)
    expect(geometry.totalWidth).toBeGreaterThan(200)
    expect(geometry.minWidth).toBeGreaterThanOrEqual(DEFAULT_MIN_FRET_WIDTH)
  })

  it('maps frets to x positions and edges', () => {
    const geometry = computeFretGeometry({ fretCount: 17, nutX: 50 })
    expect(centerForFret(geometry, 0)).toBe(50)
    expect(centerForFret(geometry, 1)).toBeCloseTo(geometry.spaces[0].center, 6)
    expect(leftEdgeForFret(geometry, 1)).toBeCloseTo(50, 6)
    expect(rightEdgeForFret(geometry, 1)).toBeCloseTo(50 + geometry.spaces[0].width, 6)
  })
})
