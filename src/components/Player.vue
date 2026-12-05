<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { BackingTrack, isWebAudioSupported } from '../audio/BackingTrack.js'
import { TRACK_OPTIONS } from '../audio/tracks.js'
import { TONIC_OPTIONS } from '../music/pitch.js'
import { PENTATONIC } from '../music/scales.js'
import {
  BPM_MAX,
  BPM_MIN,
  parseBpmInput,
  setBpm,
  setTrack,
  setTransport,
  state
} from '../stores/trainer.js'

const supported = isWebAudioSupported()
const bpmInput = ref(String(state.bpm))
const bpmError = ref('')
let engine = null

onMounted(() => {
  if (!supported) return
  engine = new BackingTrack({
    tonicPc: state.tonic,
    flavor: state.flavor,
    track: state.track,
    bpm: state.bpm,
    onStateChange: (status) => setTransport(status)
  })
})

onBeforeUnmount(() => {
  engine?.destroy()
  engine = null
})

watch(
  () => [state.tonic, state.flavor],
  ([tonic, flavor]) => engine?.setKey(tonic, flavor)
)

watch(
  () => state.bpm,
  (bpm) => {
    engine?.setBpm(bpm)
    bpmInput.value = String(bpm)
  }
)

watch(
  () => state.track,
  (track) => engine?.setTrack(track)
)

const isPlaying = computed(() => state.transport === 'playing')
const statusLabel = computed(() => {
  if (state.transport === 'playing') return 'Играет'
  if (state.transport === 'paused') return 'Пауза'
  return 'Остановлено'
})
const tonicLabel = computed(
  () => TONIC_OPTIONS.find((option) => option.pc === state.tonic)?.label ?? ''
)
const flavorLabel = computed(() => PENTATONIC[state.flavor]?.label ?? '')
const trackLabel = computed(
  () => TRACK_OPTIONS.find((option) => option.id === state.track)?.label ?? ''
)
const trackDescription = computed(
  () => TRACK_OPTIONS.find((option) => option.id === state.track)?.description ?? ''
)

async function togglePlay() {
  if (!engine) return
  if (state.transport === 'playing') engine.pause()
  else await engine.play()
}

function stop() {
  engine?.stop()
}

function onTrackChange(event) {
  setTrack(event.target.value)
}

function onBpmInput(event) {
  bpmInput.value = event.target.value
  if (bpmError.value) bpmError.value = ''
}

function commitBpm() {
  const result = parseBpmInput(bpmInput.value)
  if (!result.ok) {
    bpmError.value = result.error
    return
  }
  bpmError.value = ''
  setBpm(result.value)
}
</script>

<template>
  <section class="player">
    <p v-if="!supported" class="audio-warning">
      Web Audio API не поддерживается этим браузером — воспроизведение бэкинг-трека недоступно.
      Откройте страницу в другом браузере.
    </p>

    <div class="player-controls">
      <button
        type="button"
        class="transport-button transport-button--primary"
        :disabled="!supported"
        @click="togglePlay"
      >
        {{ isPlaying ? 'Пауза' : 'Играть' }}
      </button>

      <button
        type="button"
        class="transport-button"
        :disabled="!supported || state.transport === 'idle'"
        @click="stop"
      >
        Стоп
      </button>

      <label class="track-field">
        <span class="bpm-label">Трек</span>
        <select
          :value="state.track"
          :disabled="!supported"
          :title="trackDescription"
          @change="onTrackChange"
        >
          <option v-for="option in TRACK_OPTIONS" :key="option.id" :value="option.id">
            {{ option.label }}
          </option>
        </select>
      </label>

      <label class="bpm-field">
        <span class="bpm-label">Темп</span>
        <input
          type="number"
          :min="BPM_MIN"
          :max="BPM_MAX"
          step="1"
          inputmode="numeric"
          :value="bpmInput"
          :disabled="!supported"
          @input="onBpmInput"
          @change="commitBpm"
          @keyup.enter="commitBpm"
        />
        <span class="bpm-unit">BPM</span>
      </label>

      <span class="transport-status">{{ statusLabel }}</span>
    </div>

    <p v-if="bpmError" class="bpm-error">{{ bpmError }}</p>

    <p class="player-hint">
      {{ tonicLabel }} · {{ flavorLabel }} пентатоника · трек «{{ trackLabel }}» —
      {{ trackDescription }} · диапазон темпа {{ BPM_MIN }}–{{ BPM_MAX }} BPM
    </p>
  </section>
</template>
