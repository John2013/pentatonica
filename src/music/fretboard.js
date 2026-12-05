import { mod12, noteName, preferFlats } from './pitch.js'
import { flavorInfo } from './scales.js'

export const STANDARD_TUNING = [
  { string: 6, label: 'E', midi: 40 },
  { string: 5, label: 'A', midi: 45 },
  { string: 4, label: 'D', midi: 50 },
  { string: 3, label: 'G', midi: 55 },
  { string: 2, label: 'B', midi: 59 },
  { string: 1, label: 'E', midi: 64 }
]

export const DEFAULT_FRET_COUNT = 17

export const BOX_PALETTE = ['#e05a5a', '#e6a23c', '#7cb342', '#4a90d9', '#b06ab3']

// Window definitions relative to the tonic on the sixth string.
// Widths follow the five pentatonic positions: 4 / 4 / 5 / 4 / 5 frets.
export const BOX_DEFINITIONS = [
  { index: 0, start: 0, width: 4 },
  { index: 1, start: 2, width: 4 },
  { index: 2, start: 4, width: 5 },
  { index: 3, start: 7, width: 4 },
  { index: 4, start: 9, width: 5 }
]

export function rootFretOnLowE(tonicPc) {
  const lowE = STANDARD_TUNING[0].midi
  return mod12(tonicPc - mod12(lowE))
}

export function boxWindows(tonicPc, fretCount = DEFAULT_FRET_COUNT) {
  const root = rootFretOnLowE(tonicPc)
  const windows = []
  // Cover the visible neck plus neighbouring octaves for continuity.
  for (let octave = -1; octave <= 2; octave += 1) {
    for (const definition of BOX_DEFINITIONS) {
      const start = root + definition.start + octave * 12
      const end = start + definition.width - 1
      const visibleStart = Math.max(0, start)
      const visibleEnd = Math.min(fretCount, end)
      if (visibleStart > visibleEnd) continue
      windows.push({
        index: definition.index,
        start,
        end,
        width: definition.width,
        visibleStart,
        visibleEnd
      })
    }
  }
  return windows
}

export function boxIndicesForFret(fret, windows) {
  const found = []
  for (const window of windows) {
    if (fret >= window.start && fret <= window.end && !found.includes(window.index)) {
      found.push(window.index)
    }
  }
  return found.sort((a, b) => a - b)
}

export function buildFretboard(tonicPc, flavor, options = {}) {
  const { jazzNotes = false, fretCount = DEFAULT_FRET_COUNT } = options
  const info = flavorInfo(flavor)
  const useFlats = preferFlats(tonicPc, flavor)
  const basePc = mod12(tonicPc)
  const scalePcs = info.intervals.map((interval) => mod12(basePc + interval))
  const jazzPc = mod12(basePc + info.jazzInterval)
  const windows = boxWindows(basePc, fretCount)

  const strings = STANDARD_TUNING.map((tuning) => {
    const positions = []
    for (let fret = 0; fret <= fretCount; fret += 1) {
      const midi = tuning.midi + fret
      const pitchClass = mod12(midi)
      const inScale = scalePcs.includes(pitchClass)
      const isJazz = jazzNotes && pitchClass === jazzPc
      const isRoot = inScale && pitchClass === basePc
      const interval = mod12(pitchClass - basePc)
      const degreeIndex = info.intervals.indexOf(interval)
      const degree = inScale
        ? info.degrees[degreeIndex]
        : isJazz
          ? info.jazzDegree
          : null
      const boxes = inScale && !isJazz ? boxIndicesForFret(fret, windows) : []
      positions.push({
        string: tuning.string,
        fret,
        midi,
        pitchClass,
        inScale,
        isJazz,
        isRoot,
        audible: inScale || isJazz,
        degree,
        name: noteName(pitchClass, useFlats),
        boxes
      })
    }
    return { ...tuning, positions }
  })

  return {
    tonicPc: basePc,
    flavor,
    fretCount,
    useFlats,
    scalePcs,
    jazzPc,
    jazzNotes,
    strings,
    windows
  }
}
