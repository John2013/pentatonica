<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { buildFretboard, BOX_PALETTE } from '../music/fretboard.js'
import {
  gradientPairs as buildGradientPairs,
  markerFillFor
} from '../music/boxColors.js'
import {
  centerForFret,
  computeFretGeometry,
  leftEdgeForFret,
  rightEdgeForFret
} from '../music/fretGeometry.js'
import { state } from '../stores/trainer.js'

const FRET_COUNT = 17
const STRING_COUNT = 6
const PADDING_LEFT = 62
const PADDING_RIGHT = 18
const PADDING_TOP = 34
const PADDING_BOTTOM = 22
const STRING_SPACING = 30
const MARKER_RADIUS = 13
const BOARD_HEIGHT = (STRING_COUNT - 1) * STRING_SPACING
const SVG_HEIGHT = PADDING_TOP + BOARD_HEIGHT + PADDING_BOTTOM
const MIN_FRET_WIDTH = 26
const INLAY_FRETS = [3, 5, 7, 9, 12, 15]

const wrapper = ref(null)
const availableWidth = ref(1000)
let observer = null

onMounted(() => {
  if (typeof ResizeObserver !== 'undefined' && wrapper.value) {
    observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect?.width ?? 0
      if (width > 0) availableWidth.value = width
    })
    observer.observe(wrapper.value)
  }
  if (wrapper.value?.clientWidth) availableWidth.value = wrapper.value.clientWidth
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})

const board = computed(() =>
  buildFretboard(state.tonic, state.flavor, {
    jazzNotes: state.jazzNotes,
    fretCount: FRET_COUNT
  })
)

const geometry = computed(() =>
  computeFretGeometry({
    fretCount: FRET_COUNT,
    minFretWidth: MIN_FRET_WIDTH,
    availableWidth: Math.max(0, availableWidth.value - PADDING_LEFT - PADDING_RIGHT),
    nutX: PADDING_LEFT
  })
)

const svgWidth = computed(() => PADDING_LEFT + geometry.value.totalWidth + PADDING_RIGHT)

const JAZZ_FILL = '#141821'

const gradientPairs = computed(() => buildGradientPairs(BOX_PALETTE))

function yForString(stringIndex) {
  return PADDING_TOP + (STRING_COUNT - 1 - stringIndex) * STRING_SPACING
}

function xForPosition(fret) {
  if (fret <= 0) return geometry.value.nutX - 18
  return centerForFret(geometry.value, fret)
}

function bandStart(window) {
  if (window.visibleStart <= 0) return geometry.value.nutX
  return leftEdgeForFret(geometry.value, window.visibleStart)
}

function bandEnd(window) {
  if (window.visibleEnd <= 0) return geometry.value.nutX
  return rightEdgeForFret(geometry.value, window.visibleEnd)
}

function bandVisible(window) {
  return window.visibleEnd >= 1
}

function markerFill(position) {
  if (position.isJazz) return JAZZ_FILL
  return markerFillFor(position.boxes)
}

function markerClass(position) {
  return {
    'note-marker--root': position.isRoot,
    'note-marker--jazz': position.isJazz
  }
}

function fretLabelX(fret) {
  return centerForFret(geometry.value, fret)
}
</script>

<template>
  <section class="fretboard">
    <div class="fretboard-legend">
      <span v-for="(color, index) in BOX_PALETTE" :key="color" class="legend-item">
        <span class="legend-swatch" :style="{ background: color }"></span>
        Бокс {{ index + 1 }}
      </span>
    </div>

    <div ref="wrapper" class="fretboard-wrapper">
      <svg
        :width="svgWidth"
        :height="SVG_HEIGHT"
        :viewBox="`0 0 ${svgWidth} ${SVG_HEIGHT}`"
        role="img"
        aria-label="Гриф гитары с нотами выбранной пентатоники"
      >
        <defs>
          <linearGradient
            v-for="pair in gradientPairs"
            :id="pair.id"
            :key="pair.id"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="0%"
          >
            <stop offset="0%" :stop-color="BOX_PALETTE[pair.first]" />
            <stop offset="100%" :stop-color="BOX_PALETTE[pair.second]" />
          </linearGradient>
        </defs>

        <!-- Box bands -->
        <g class="box-bands">
          <rect
            v-for="window in board.windows.filter(bandVisible)"
            :key="`band-${window.index}-${window.start}`"
            :x="bandStart(window)"
            :y="PADDING_TOP - 10"
            :width="Math.max(0, bandEnd(window) - bandStart(window))"
            :height="BOARD_HEIGHT + 20"
            :fill="BOX_PALETTE[window.index]"
            fill-opacity="0.1"
            :stroke="BOX_PALETTE[window.index]"
            stroke-opacity="0.3"
          />
          <text
            v-for="window in board.windows.filter(bandVisible)"
            :key="`band-label-${window.index}-${window.start}`"
            :x="(bandStart(window) + bandEnd(window)) / 2"
            :y="PADDING_TOP - 16"
            class="box-band-label"
            :fill="BOX_PALETTE[window.index]"
          >
            {{ window.index + 1 }}
          </text>
        </g>

        <!-- Strings -->
        <g class="strings">
          <line
            v-for="(string, stringIndex) in board.strings"
            :key="`string-${string.string}`"
            :x1="PADDING_LEFT"
            :x2="geometry.endX"
            :y1="yForString(stringIndex)"
            :y2="yForString(stringIndex)"
            stroke="#8d94a6"
            :stroke-width="1 + stringIndex * 0.25"
          />
        </g>

        <!-- Frets -->
        <g class="frets">
          <line
            v-for="space in geometry.spaces"
            :key="`fret-${space.fret}`"
            :x1="space.x + space.width"
            :x2="space.x + space.width"
            :y1="PADDING_TOP - 6"
            :y2="PADDING_TOP + BOARD_HEIGHT + 6"
            stroke="#6c7385"
            stroke-width="1.4"
          />
          <line
            :x1="geometry.nutX"
            :x2="geometry.nutX"
            :y1="PADDING_TOP - 8"
            :y2="PADDING_TOP + BOARD_HEIGHT + 8"
            stroke="#e8eaf0"
            stroke-width="4"
          />
        </g>

        <!-- Inlays -->
        <g class="inlays">
          <circle
            v-for="fret in INLAY_FRETS"
            :key="`inlay-${fret}`"
            :cx="fretLabelX(fret)"
            :cy="PADDING_TOP + BOARD_HEIGHT / 2"
            r="3"
            fill="#3c4354"
          />
        </g>

        <!-- Open string tuning labels -->
        <g class="tuning-labels">
          <text
            v-for="(string, stringIndex) in board.strings"
            :key="`tuning-${string.string}`"
            :x="8"
            :y="yForString(stringIndex) + 4"
            class="tuning-label"
          >
            {{ string.label }}
          </text>
        </g>

        <!-- Note markers -->
        <g class="notes">
          <g
            v-for="(string, stringIndex) in board.strings"
            :key="`notes-${string.string}`"
          >
            <template
              v-for="position in string.positions.filter((item) => item.audible)"
              :key="`note-${string.string}-${position.fret}`"
            >
              <circle
                :cx="xForPosition(position.fret)"
                :cy="yForString(stringIndex)"
                :r="MARKER_RADIUS"
                :fill="markerFill(position)"
                class="note-marker"
                :class="markerClass(position)"
                :stroke="position.isJazz ? '#ffd54f' : position.isRoot ? '#ffffff' : 'rgba(0,0,0,0.35)'"
                :stroke-width="position.isRoot ? 2.6 : position.isJazz ? 1.8 : 1"
                :stroke-dasharray="position.isJazz ? '3 2' : undefined"
              >
                <title>{{ position.name }} · {{ position.degree }}</title>
              </circle>
              <text
                :x="xForPosition(position.fret)"
                :y="yForString(stringIndex) - 1"
                class="note-degree"
                text-anchor="middle"
              >
                {{ position.degree }}
              </text>
              <text
                :x="xForPosition(position.fret)"
                :y="yForString(stringIndex) + 9"
                class="note-name"
                text-anchor="middle"
              >
                {{ position.name }}
              </text>
            </template>
          </g>
        </g>

        <!-- Fret numbers -->
        <g class="fret-numbers">
          <text
            v-for="space in geometry.spaces"
            :key="`number-${space.fret}`"
            :x="space.center"
            :y="SVG_HEIGHT - 6"
            class="fret-number"
            text-anchor="middle"
          >
            {{ space.fret }}
          </text>
        </g>
      </svg>
    </div>
  </section>
</template>
