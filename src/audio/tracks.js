import { mod12 } from '../music/pitch.js'
import { QUALITIES } from './harmony.js'

export const DEFAULT_TRACK = 'blues'

function bar(offset, quality, second = null) {
  return { offset, quality, second }
}

// Rhythm arrays use 16th-note step indices inside one bar (0..15).
// Keep the arrangement sparse: the player needs room on top.
export const TRACKS = {
  blues: {
    id: 'blues',
    label: 'Блюз',
    description: '12 тактов, свинг, доминантовые септимы',
    swing: true,
    hatEvery: 2,
    openHat: null,
    fillEvery: 12,
    kick: [0, 8],
    snare: [4, 12],
    ghostSnare: [],
    bass: [0, 8],
    bassIntervals: [0, 7],
    chords: [0, 10],
    chordBase: 48,
    bassBase: 36,
    chordLength: 1.8,
    bassLength: 3,
    bars(flavor) {
      const quality = flavor === 'minor' ? 'm7' : '7'
      const roots = [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7]
      return roots.map((offset, index) =>
        bar(offset, quality, index === 11 ? { offset: 5, quality } : null)
      )
    }
  },

  rock: {
    id: 'rock',
    label: 'Рок',
    description: '8 тактов, квинтовые аккорды',
    swing: false,
    hatEvery: 2,
    openHat: null,
    fillEvery: 8,
    kick: [0, 6, 8],
    snare: [4, 12],
    ghostSnare: [],
    bass: [0, 4, 8, 12],
    bassIntervals: [0, 0, 7, 0],
    chords: [0, 8],
    chordBase: 40,
    bassBase: 28,
    chordLength: 2.2,
    bassLength: 1.6,
    bars(flavor) {
      const offsets =
        flavor === 'minor'
          ? [0, 8, 10, 0, 0, 8, 10, 7]
          : [0, 10, 5, 0, 0, 10, 5, 7]
      return offsets.map((offset) => bar(offset, 'power'))
    }
  },

  pop: {
    id: 'pop',
    label: 'Поп',
    description: '8 тактов, I–V–vi–IV',
    swing: false,
    hatEvery: 2,
    openHat: null,
    fillEvery: 8,
    kick: [0, 4, 8, 12],
    snare: [4, 12],
    ghostSnare: [],
    bass: [0, 8],
    bassIntervals: [0, 7],
    chords: [0, 8],
    chordBase: 52,
    bassBase: 36,
    chordLength: 2.4,
    bassLength: 3,
    bars(flavor) {
      const pattern =
        flavor === 'minor'
          ? [bar(0, 'min'), bar(8, 'maj'), bar(3, 'maj'), bar(10, 'maj')]
          : [bar(0, 'maj'), bar(7, 'maj'), bar(9, 'min'), bar(5, 'maj')]
      return [...pattern, ...pattern]
    }
  },

  funk: {
    id: 'funk',
    label: 'Фанк',
    description: '8 тактов, синкопированный вамп с 9-й',
    swing: false,
    hatEvery: 2,
    openHat: 14,
    fillEvery: 8,
    kick: [0, 6, 10],
    snare: [4, 12],
    ghostSnare: [7],
    bass: [0, 3, 6, 10],
    bassIntervals: [0, 0, 7, 0],
    chords: [0, 10],
    chordBase: 48,
    bassBase: 28,
    chordLength: 1.2,
    bassLength: 0.8,
    bars(flavor) {
      const quality = flavor === 'minor' ? 'm9' : 'dom9'
      return Array.from({ length: 8 }, () => bar(0, quality))
    }
  },

  jazz: {
    id: 'jazz',
    label: 'Джаз',
    description: '8 тактов, ii–V–I со свингом',
    swing: true,
    hatEvery: 2,
    openHat: null,
    fillEvery: 8,
    kick: [0],
    snare: [4, 12],
    ghostSnare: [],
    bass: [0, 4, 8, 12],
    bassIntervals: [0, 7, 0, 5],
    chords: [0, 10],
    chordBase: 48,
    bassBase: 36,
    chordLength: 2.2,
    bassLength: 1.5,
    bars(flavor) {
      const isMinor = flavor === 'minor'
      const ii = bar(2, 'm7')
      const v = bar(7, '7')
      const i = bar(0, isMinor ? 'm7' : 'maj7')
      return [ii, v, i, i, ii, v, i, i]
    }
  }
}

export const TRACK_OPTIONS = Object.values(TRACKS).map(({ id, label, description }) => ({
  id,
  label,
  description
}))

export function trackPreset(trackId) {
  return TRACKS[trackId] ?? TRACKS.blues
}

export function buildTrackProgression(trackId, tonicPc, flavor) {
  const preset = trackPreset(trackId)
  const base = mod12(tonicPc)
  return preset.bars(flavor).map((item, index) => {
    const second = item.second
      ? {
          rootPc: mod12(base + item.second.offset),
          intervals: QUALITIES[item.second.quality] ?? QUALITIES.maj
        }
      : null
    return {
      index,
      quality: item.quality,
      rootPc: mod12(base + item.offset),
      intervals: QUALITIES[item.quality] ?? QUALITIES.maj,
      second
    }
  })
}
