import { mod12 } from './pitch.js'

export const PENTATONIC = {
  minor: {
    id: 'minor',
    label: 'Минорная',
    intervals: [0, 3, 5, 7, 10],
    degrees: ['1', 'b3', '4', '5', 'b7'],
    jazzInterval: 6,
    jazzDegree: 'b5',
    jazzLabel: 'блюзовая нота'
  },
  major: {
    id: 'major',
    label: 'Мажорная',
    intervals: [0, 2, 4, 7, 9],
    degrees: ['1', '2', '3', '5', '6'],
    jazzInterval: 3,
    jazzDegree: 'b3',
    jazzLabel: 'блюзовая нота'
  }
}

export const FLAVORS = ['minor', 'major']

export function flavorInfo(flavor) {
  return PENTATONIC[flavor] ?? PENTATONIC.minor
}

export function scalePitchClasses(tonicPc, flavor) {
  const info = flavorInfo(flavor)
  return info.intervals.map((interval) => mod12(tonicPc + interval))
}

export function degreeForPitchClass(tonicPc, pitchClass, flavor) {
  const info = flavorInfo(flavor)
  const interval = mod12(pitchClass - tonicPc)
  const index = info.intervals.indexOf(interval)
  if (index >= 0) return info.degrees[index]
  if (interval === info.jazzInterval) return info.jazzDegree
  return null
}
