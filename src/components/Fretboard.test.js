// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import Fretboard from './Fretboard.vue'
import { buildFretboard } from '../music/fretboard.js'
import { resetTrainer, setJazzNotes, setTonic } from '../stores/trainer.js'

function expectedMarkerCount(tonic, flavor, jazzNotes = false) {
  return buildFretboard(tonic, flavor, { jazzNotes })
    .strings.flatMap((string) => string.positions)
    .filter((position) => position.audible).length
}

describe('Fretboard', () => {
  beforeEach(() => resetTrainer())

  it('renders one marker per audible note and highlights roots', () => {
    const wrapper = mount(Fretboard)
    expect(wrapper.findAll('.note-marker')).toHaveLength(expectedMarkerCount(9, 'minor'))
    expect(wrapper.findAll('.note-marker--root').length).toBeGreaterThan(0)
  })

  it('renders jazz notes only when the toggle is enabled', async () => {
    const wrapper = mount(Fretboard)
    expect(wrapper.findAll('.note-marker--jazz')).toHaveLength(0)
    setJazzNotes(true)
    await nextTick()
    expect(wrapper.findAll('.note-marker--jazz').length).toBeGreaterThan(0)
  })

  it('re-renders markers when the tonic changes', async () => {
    const wrapper = mount(Fretboard)
    setTonic(0)
    await nextTick()
    expect(wrapper.findAll('.note-marker')).toHaveLength(expectedMarkerCount(0, 'minor'))
  })
})
