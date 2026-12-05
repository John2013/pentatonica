export const PITCH_CLASS_COUNT = 12

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

// Major key centres that are conventionally notated with flats.
const FLAT_MAJOR_TONICS = new Set([1, 3, 5, 8, 10])
// For a minor pentatonic the spelling follows its relative major (tonic + 3).
const FLAT_MAJOR_FOR_MINOR = new Set([1, 3, 5, 6, 8, 10])

export const TONIC_OPTIONS = [
  { pc: 0, label: 'C' },
  { pc: 1, label: 'C#/Db' },
  { pc: 2, label: 'D' },
  { pc: 3, label: 'D#/Eb' },
  { pc: 4, label: 'E' },
  { pc: 5, label: 'F' },
  { pc: 6, label: 'F#/Gb' },
  { pc: 7, label: 'G' },
  { pc: 8, label: 'G#/Ab' },
  { pc: 9, label: 'A' },
  { pc: 10, label: 'A#/Bb' },
  { pc: 11, label: 'B' }
]

export function mod12(value) {
  return ((value % 12) + 12) % 12
}

export function pitchClassOfMidi(midi) {
  return mod12(midi)
}

export function preferFlats(tonicPc, flavor) {
  if (flavor === 'minor') {
    const relativeMajor = mod12(tonicPc + 3)
    return FLAT_MAJOR_FOR_MINOR.has(relativeMajor)
  }
  return FLAT_MAJOR_TONICS.has(mod12(tonicPc))
}

export function noteName(pitchClass, useFlats = false) {
  const names = useFlats ? FLAT_NAMES : SHARP_NAMES
  return names[mod12(pitchClass)]
}

export function noteNameFor(tonicPc, flavor, pitchClass) {
  return noteName(pitchClass, preferFlats(tonicPc, flavor))
}

export function midiToFrequency(midi) {
  return 440 * 2 ** ((midi - 69) / 12)
}
