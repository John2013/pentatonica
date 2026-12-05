<script setup>
import { TONIC_OPTIONS } from '../music/pitch.js'
import { FLAVORS, PENTATONIC } from '../music/scales.js'
import { setFlavor, setJazzNotes, setTonic, state } from '../stores/trainer.js'
</script>

<template>
  <section class="selector">
    <div class="selector-block">
      <span class="control-label" id="tonic-label">Тоника</span>
      <div class="tonic-buttons" role="group" aria-labelledby="tonic-label">
        <button
          v-for="tonic in TONIC_OPTIONS"
          :key="tonic.pc"
          type="button"
          class="tonic-button"
          :class="{ active: state.tonic === tonic.pc }"
          :aria-pressed="state.tonic === tonic.pc"
          @click="setTonic(tonic.pc)"
        >
          {{ tonic.label }}
        </button>
      </div>
    </div>

    <div class="selector-row">
      <div class="selector-block">
        <span class="control-label" id="flavor-label">Лад</span>
        <div class="segmented" role="group" aria-labelledby="flavor-label">
          <button
            v-for="flavor in FLAVORS"
            :key="flavor"
            type="button"
            class="segmented-button"
            :class="{ active: state.flavor === flavor }"
            :aria-pressed="state.flavor === flavor"
            @click="setFlavor(flavor)"
          >
            {{ PENTATONIC[flavor].label }}
          </button>
        </div>
      </div>

      <label class="toggle">
        <input
          type="checkbox"
          :checked="state.jazzNotes"
          @change="setJazzNotes($event.target.checked)"
        />
        <span>Джазовые ноты</span>
      </label>
    </div>
  </section>
</template>
