import { describe, expect, it } from 'vitest'
import {
  BOX_DEFINITIONS,
  boxIndicesForFret,
  boxWindows,
  buildFretboard,
  rootFretOnLowE
} from './fretboard.js'

function positionsFor(board, string, fret) {
  const entry = board.strings.find((item) => item.string === string)
  return entry.positions[fret]
}

describe('fretboard', () => {
  it('uses standard tuning and a 17-fret neck', () => {
    const board = buildFretboard(9, 'minor')
    expect(board.fretCount).toBe(17)
    expect(board.strings.map((string) => string.midi)).toEqual([40, 45, 50, 55, 59, 64])
    expect(board.strings[0].positions).toHaveLength(18)
  })

  it('computes the tonic fret on the low E string', () => {
    expect(rootFretOnLowE(9)).toBe(5) // A
    expect(rootFretOnLowE(0)).toBe(8) // C
    expect(rootFretOnLowE(4)).toBe(0) // E
  })

  it('highlights the A minor pentatonic pitch classes', () => {
    const board = buildFretboard(9, 'minor')
    expect(board.scalePcs.slice().sort((a, b) => a - b)).toEqual([0, 2, 4, 7, 9])
    const a = positionsFor(board, 6, 5)
    expect(a.inScale).toBe(true)
    expect(a.isRoot).toBe(true)
    expect(a.degree).toBe('1')
    expect(a.name).toBe('A')
    const c = positionsFor(board, 6, 8)
    expect(c.inScale).toBe(true)
    expect(c.degree).toBe('b3')
    expect(c.name).toBe('C')
    const outside = positionsFor(board, 6, 6)
    expect(outside.inScale).toBe(false)
  })

  it('highlights the A major pentatonic pitch classes', () => {
    const board = buildFretboard(9, 'major')
    expect(board.scalePcs.slice().sort((a, b) => a - b)).toEqual([1, 4, 6, 9, 11])
    expect(positionsFor(board, 6, 5).degree).toBe('1')
    expect(positionsFor(board, 6, 7).degree).toBe('2')
    expect(positionsFor(board, 6, 9).degree).toBe('3')
  })

  it('marks every tonic position as root and leaves non-scale notes unmarked', () => {
    const board = buildFretboard(7, 'minor')
    for (const string of board.strings) {
      for (const position of string.positions) {
        if (position.inScale && position.pitchClass === 7) {
          expect(position.isRoot).toBe(true)
        }
        if (!position.inScale) {
          expect(position.isRoot).toBe(false)
        }
      }
    }
  })

  it('defines five box windows of width 4/4/5/4/5', () => {
    expect(BOX_DEFINITIONS.map((box) => box.width)).toEqual([4, 4, 5, 4, 5])
    const windows = boxWindows(9) // A minor
    const primary = windows
      .filter((window) => window.start >= 5 && window.start <= 14)
      .sort((a, b) => a.index - b.index)
    expect(primary.map((window) => window.start)).toEqual([5, 7, 9, 12, 14])
    expect(primary.map((window) => window.end)).toEqual([8, 10, 13, 15, 18])
  })

  it('assigns overlapping frets to two boxes', () => {
    const windows = boxWindows(9)
    expect(boxIndicesForFret(6, windows)).toEqual([0, 4])
    expect(boxIndicesForFret(7, windows)).toEqual([0, 1])
    expect(boxIndicesForFret(9, windows)).toEqual([1, 2])
    expect(boxIndicesForFret(12, windows)).toEqual([2, 3])
    expect(boxIndicesForFret(14, windows)).toEqual([3, 4])
  })

  it('adds jazz notes only when enabled and keeps them out of boxes', () => {
    const off = buildFretboard(9, 'minor')
    const offJazz = off.strings
      .flatMap((string) => string.positions)
      .filter((position) => position.isJazz)
    expect(offJazz).toHaveLength(0)

    const on = buildFretboard(9, 'minor', { jazzNotes: true })
    const jazz = on.strings
      .flatMap((string) => string.positions)
      .filter((position) => position.isJazz)
    expect(jazz.length).toBeGreaterThan(0)
    for (const position of jazz) {
      expect(position.inScale).toBe(false)
      expect(position.degree).toBe('b5')
      expect(position.boxes).toEqual([])
    }
  })

  it('adds the major blue note (b3) when enabled', () => {
    const board = buildFretboard(9, 'major', { jazzNotes: true })
    const jazz = board.strings
      .flatMap((string) => string.positions)
      .filter((position) => position.isJazz)
    expect(jazz.length).toBeGreaterThan(0)
    for (const position of jazz) {
      expect(position.pitchClass).toBe(0) // C is b3 of A major
      expect(position.degree).toBe('b3')
    }
  })
})
