// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import Player from './Player.vue'
import { resetTrainer, state } from '../stores/trainer.js'

describe('Player', () => {
  beforeEach(() => resetTrainer())

  it('shows a Web Audio warning and disables controls when unsupported', () => {
    const wrapper = mount(Player)
    expect(wrapper.find('.audio-warning').exists()).toBe(true)
    for (const button of wrapper.findAll('.transport-button')) {
      expect(button.attributes('disabled')).toBeDefined()
    }
    wrapper.unmount()
  })

  it('changes the backing track via the selector', async () => {
    window.AudioContext = class {}
    try {
      const wrapper = mount(Player)
      const select = wrapper.find('select')
      expect(select.exists()).toBe(true)
      await select.setValue('funk')
      expect(state.track).toBe('funk')
      wrapper.unmount()
    } finally {
      delete window.AudioContext
    }
  })

  it('rejects an out-of-range BPM with a range hint', async () => {
    window.AudioContext = class {}
    try {
      const wrapper = mount(Player)
      const input = wrapper.find('input[type="number"]')
      await input.setValue('300')
      await input.trigger('change')
      await nextTick()
      expect(wrapper.find('.bpm-error').text()).toContain('40–240')
      wrapper.unmount()
    } finally {
      delete window.AudioContext
    }
  })
})
