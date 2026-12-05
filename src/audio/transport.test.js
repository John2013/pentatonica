import { describe, expect, it } from 'vitest'
import { TRANSPORT, nextTransportState } from './transport.js'
import { BackingTrack, isWebAudioSupported } from './BackingTrack.js'

function createParam(value = 0) {
  return {
    value,
    setValueAtTime(next) {
      this.value = next
      return this
    },
    linearRampToValueAtTime(next) {
      this.value = next
      return this
    },
    exponentialRampToValueAtTime(next) {
      this.value = next
      return this
    },
    cancelScheduledValues() {
      return this
    }
  }
}

function createNode() {
  return {
    connect() {
      return this
    },
    disconnect() {
      return this
    }
  }
}

class FakeAudioContext {
  constructor() {
    this.currentTime = 0
    this.sampleRate = 8000
    this.state = 'running'
    this.destination = createNode()
  }

  createGain() {
    const node = createNode()
    node.gain = createParam(1)
    return node
  }

  createOscillator() {
    const node = createNode()
    node.type = 'sine'
    node.frequency = createParam(440)
    node.detune = createParam(0)
    node.start = () => {}
    node.stop = () => {}
    return node
  }

  createBiquadFilter() {
    const node = createNode()
    node.type = 'lowpass'
    node.frequency = createParam(1000)
    node.Q = createParam(1)
    return node
  }

  createBufferSource() {
    const node = createNode()
    node.buffer = null
    node.loop = false
    node.start = () => {}
    node.stop = () => {}
    return node
  }

  createBuffer(_channels, length) {
    const data = new Float32Array(length)
    return { getChannelData: () => data }
  }

  resume() {
    this.resumed = true
    this.state = 'running'
    return Promise.resolve()
  }

  close() {
    return Promise.resolve()
  }
}

describe('transport state machine', () => {
  it('plays from idle or paused', () => {
    expect(nextTransportState(TRANSPORT.IDLE, 'play')).toBe(TRANSPORT.PLAYING)
    expect(nextTransportState(TRANSPORT.PAUSED, 'play')).toBe(TRANSPORT.PLAYING)
    expect(nextTransportState(TRANSPORT.PLAYING, 'play')).toBe(TRANSPORT.PLAYING)
  })

  it('pauses only while playing', () => {
    expect(nextTransportState(TRANSPORT.PLAYING, 'pause')).toBe(TRANSPORT.PAUSED)
    expect(nextTransportState(TRANSPORT.IDLE, 'pause')).toBe(TRANSPORT.IDLE)
    expect(nextTransportState(TRANSPORT.PAUSED, 'pause')).toBe(TRANSPORT.PAUSED)
  })

  it('stops to idle from any state', () => {
    expect(nextTransportState(TRANSPORT.PLAYING, 'stop')).toBe(TRANSPORT.IDLE)
    expect(nextTransportState(TRANSPORT.PAUSED, 'stop')).toBe(TRANSPORT.IDLE)
    expect(nextTransportState(TRANSPORT.IDLE, 'stop')).toBe(TRANSPORT.IDLE)
  })
})

describe('BackingTrack', () => {
  it('reports no Web Audio support outside the browser', () => {
    expect(isWebAudioSupported()).toBe(false)
  })

  it('does not start audio on construction', () => {
    const track = new BackingTrack()
    expect(track.status).toBe('idle')
    expect(track.timer).toBeNull()
    expect(track.ctx).toBeNull()
  })

  it('keeps key, flavor and tempo in sync without an audio context', () => {
    const track = new BackingTrack()
    expect(track.bpm).toBe(90)
    track.setBpm(10)
    expect(track.bpm).toBe(40)
    track.setBpm(400)
    expect(track.bpm).toBe(240)
    track.setKey(0, 'major')
    expect(track.tonicPc).toBe(0)
    expect(track.flavor).toBe('major')
    expect(track.progression[0].rootPc).toBe(0)
  })

  it('adjusts step duration live with tempo', () => {
    const track = new BackingTrack()
    const slow = track.stepDuration()
    track.setBpm(180)
    expect(track.stepDuration()).toBeLessThan(slow)
  })

  it('plays, pauses preserving position, and stops resetting position', async () => {
    const context = new FakeAudioContext()
    const statuses = []
    const track = new BackingTrack({
      audioContextFactory: () => context,
      onStateChange: (status) => statuses.push(status)
    })
    const scheduled = []
    const scheduleStep = track.scheduleStep.bind(track)
    track.scheduleStep = (step, time) => {
      scheduled.push(step)
      scheduleStep(step, time)
    }

    await track.play()
    expect(track.status).toBe('playing')
    expect(track.timer).not.toBeNull()
    expect(scheduled[0]).toBe(0)

    track.pause()
    expect(track.status).toBe('paused')
    expect(track.timer).toBeNull()
    const stepAtPause = track.step
    const countAtPause = scheduled.length

    await track.play()
    expect(track.status).toBe('playing')
    expect(scheduled[countAtPause]).toBe(stepAtPause)

    track.stop()
    expect(track.status).toBe('idle')
    expect(track.step).toBe(0)
    expect(statuses).toEqual(['playing', 'paused', 'playing', 'idle'])

    track.destroy()
    expect(track.timer).toBeNull()
  })

  it('resumes a suspended audio context before scheduling', async () => {
    const context = new FakeAudioContext()
    context.state = 'suspended'
    const track = new BackingTrack({ audioContextFactory: () => context })
    await track.play()
    expect(context.resumed).toBe(true)
    expect(track.status).toBe('playing')
    track.destroy()
  })

  it('switches presets and loop length without replacing the scheduler', async () => {
    const context = new FakeAudioContext()
    const track = new BackingTrack({ audioContextFactory: () => context, track: 'blues' })
    expect(track.progression).toHaveLength(12)
    await track.play()
    const timer = track.timer
    track.setTrack('funk')
    expect(track.track).toBe('funk')
    expect(track.progression).toHaveLength(8)
    expect(track.timer).toBe(timer)
    track.destroy()
  })

  it('keeps the selected preset when the key changes', () => {
    const track = new BackingTrack({ track: 'jazz' })
    track.setKey(0, 'major')
    expect(track.track).toBe('jazz')
    expect(track.progression[0].rootPc).toBe(2)
  })

  it('retunes the loop without replacing the scheduler', async () => {
    const context = new FakeAudioContext()
    const track = new BackingTrack({ audioContextFactory: () => context })
    await track.play()
    const timer = track.timer
    track.setKey(2, 'major')
    expect(track.timer).toBe(timer)
    expect(track.progression[0].rootPc).toBe(2)
    track.destroy()
  })
})
