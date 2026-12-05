export const DEFAULT_MIN_FRET_WIDTH = 24
export const DEFAULT_SCALE_LENGTH = 648

export function rawFretWidths(fretCount, scaleLength = DEFAULT_SCALE_LENGTH) {
  const widths = []
  for (let fret = 1; fret <= fretCount; fret += 1) {
    const before = scaleLength * (1 - 2 ** (-(fret - 1) / 12))
    const after = scaleLength * (1 - 2 ** (-fret / 12))
    widths.push(after - before)
  }
  return widths
}

export function computeFretGeometry(options = {}) {
  const {
    fretCount = 17,
    scaleLength = DEFAULT_SCALE_LENGTH,
    minFretWidth = DEFAULT_MIN_FRET_WIDTH,
    availableWidth = 0,
    nutX = 0
  } = options

  const raw = rawFretWidths(fretCount, scaleLength)
  const rawMin = Math.min(...raw)
  // Scale so the narrowest fret exactly meets the minimum, preserving 12-TET ratios.
  const baseScale = minFretWidth / rawMin
  let widths = raw.map((width) => width * baseScale)
  let totalWidth = widths.reduce((sum, width) => sum + width, 0)
  let stretched = false
  let needsScroll = false

  if (availableWidth > 0) {
    if (totalWidth <= availableWidth) {
      const factor = availableWidth / totalWidth
      widths = widths.map((width) => width * factor)
      totalWidth = availableWidth
      stretched = true
    } else {
      needsScroll = true
    }
  }

  let cursor = nutX
  const spaces = widths.map((width, index) => {
    const space = {
      fret: index + 1,
      x: cursor,
      width,
      center: cursor + width / 2
    }
    cursor += width
    return space
  })

  return {
    fretCount,
    nutX,
    spaces,
    totalWidth,
    endX: nutX + totalWidth,
    minWidth: Math.min(...widths),
    rawMin,
    stretched,
    needsScroll
  }
}

export function centerForFret(geometry, fret) {
  if (fret <= 0) return geometry.nutX
  const space = geometry.spaces[fret - 1]
  return space ? space.center : geometry.nutX
}

export function leftEdgeForFret(geometry, fret) {
  if (fret <= 0) return geometry.nutX
  const space = geometry.spaces[fret - 1]
  return space ? space.x : geometry.nutX
}

export function rightEdgeForFret(geometry, fret) {
  if (fret <= 0) return geometry.nutX
  const space = geometry.spaces[fret - 1]
  return space ? space.x + space.width : geometry.nutX
}
