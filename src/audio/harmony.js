import { mod12 } from '../music/pitch.js'

export const QUALITIES = {
  min: [0, 3, 7],
  maj: [0, 4, 7],
  m7: [0, 3, 7, 10],
  '7': [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  power: [0, 7, 12],
  m9: [0, 3, 7, 10, 14],
  dom9: [0, 4, 7, 10, 14]
}

const PROGRESSIONS = {
  minor: [
    { degree: 'i', offset: 0, quality: 'm7' },
    { degree: 'IV', offset: 5, quality: '7' },
    { degree: 'v', offset: 7, quality: 'm7' }
  ],
  major: [
    { degree: 'I', offset: 0, quality: 'maj' },
    { degree: 'IV', offset: 5, quality: 'maj' },
    { degree: 'V', offset: 7, quality: '7' }
  ]
}

const BAR_ORDER = [0, 1, 2, 0, 0, 1, 2, 0]
export const LOOP_BARS = 8

export function buildProgression(tonicPc, flavor) {
  const pattern = PROGRESSIONS[flavor] ?? PROGRESSIONS.minor
  const base = mod12(tonicPc)
  return BAR_ORDER.map((patternIndex, bar) => {
    const step = pattern[patternIndex]
    return {
      bar,
      degree: step.degree,
      quality: step.quality,
      rootPc: mod12(base + step.offset),
      intervals: QUALITIES[step.quality]
    }
  })
}

export function chordMidiNotes(rootPc, intervals, baseMidi = 48) {
  const root = baseMidi + mod12(rootPc - mod12(baseMidi))
  return intervals.map((interval) => root + interval)
}
