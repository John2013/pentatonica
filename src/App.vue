<script setup>
import Fretboard from './components/Fretboard.vue'
import Player from './components/Player.vue'
import TonicSelector from './components/TonicSelector.vue'
</script>

<template>
  <div class="app">
    <header class="app-header">
      <h1>Pentatonica</h1>
      <p class="subtitle">Тренажёр пентатоники на гитаре</p>
    </header>

    <main class="app-main">
      <section class="panel panel--selector" aria-label="Выбор тоники и лада">
        <TonicSelector />
      </section>

      <section class="panel panel--fretboard" aria-label="Гриф">
        <Fretboard />
      </section>

      <section class="panel panel--player" aria-label="Бэкинг-трек">
        <Player />
      </section>
    </main>
  </div>
</template>
