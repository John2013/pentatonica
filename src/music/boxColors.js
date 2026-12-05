import { BOX_PALETTE } from './fretboard.js'

export const FALLBACK_NOTE_FILL = '#4a5266'

export function gradientId(first, second) {
  const [low, high] = [first, second].sort((a, b) => a - b)
  return `box-grad-${low}-${high}`
}

export function markerFillFor(boxes, palette = BOX_PALETTE) {
  if (!boxes || boxes.length === 0) return FALLBACK_NOTE_FILL
  if (boxes.length === 1) return palette[boxes[0]]
  return `url(#${gradientId(boxes[0], boxes[boxes.length - 1])})`
}

export function gradientPairs(palette = BOX_PALETTE) {
  const pairs = []
  for (let first = 0; first < palette.length; first += 1) {
    for (let second = first + 1; second < palette.length; second += 1) {
      pairs.push({ first, second, id: gradientId(first, second) })
    }
  }
  return pairs
}
