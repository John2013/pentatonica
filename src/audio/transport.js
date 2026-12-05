export const TRANSPORT = {
  IDLE: 'idle',
  PLAYING: 'playing',
  PAUSED: 'paused'
}

export function nextTransportState(status, action) {
  if (action === 'play') {
    return status === 'idle' || status === 'paused' ? TRANSPORT.PLAYING : status
  }
  if (action === 'pause') {
    return status === 'playing' ? TRANSPORT.PAUSED : status
  }
  if (action === 'stop') {
    return TRANSPORT.IDLE
  }
  return status
}
