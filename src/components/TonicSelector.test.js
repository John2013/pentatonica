// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TonicSelector from './TonicSelector.vue'
import { resetTrainer, state } from '../stores/trainer.js'

describe('TonicSelector', () => {
  beforeEach(() => resetTrainer())

  it('renders twelve tonic buttons and marks exactly one active', () => {
    const wrapper = mount(TonicSelector)
    const buttons = wrapper.findAll('.tonic-button')
    expect(buttons).toHaveLength(12)
    expect(buttons.filter((button) => button.attributes('aria-pressed') === 'true')).toHaveLength(1)
    expect(wrapper.find('.tonic-button.active').text()).toBe('A')
  })

  it('updates the store when a tonic is clicked', async () => {
    const wrapper = mount(TonicSelector)
    const buttons = wrapper.findAll('.tonic-button')
    await buttons[0].trigger('click') // C
    expect(state.tonic).toBe(0)
    expect(buttons[0].attributes('aria-pressed')).toBe('true')
  })

  it('switches flavor and toggles jazz notes', async () => {
    const wrapper = mount(TonicSelector)
    const segmented = wrapper.findAll('.segmented-button')
    await segmented[1].trigger('click') // major
    expect(state.flavor).toBe('major')

    const checkbox = wrapper.find('input[type="checkbox"]')
    await checkbox.setValue(true)
    expect(state.jazzNotes).toBe(true)
  })
})
