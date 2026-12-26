import { useSyncExternalStore } from 'react'
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio'

// The position lives outside of the app state, so only what shows it renders again
let clock = { time: 0, duration: 30 }
const watchers = new Set()
let onFinish = () => {}
export const setOnFinish = (run) => { onFinish = run }
const setClock = (next) => {
  clock = next
  watchers.forEach((run) => run())
}
const subscribe = (run) => {
  watchers.add(run)
  return () => watchers.delete(run)
}
export const useClock = (pick) => useSyncExternalStore(subscribe, () => pick(clock))

let player = null
let url = ''
export function play(next, rate, loop) {
  if (!player) {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {})
    player = createAudioPlayer({ uri: next }, { updateInterval: 120 })
    player.addListener('playbackStatusUpdate', (s) => {
      if (Number.isFinite(s.currentTime)) setClock({ time: s.currentTime, duration: s.duration > 1 ? s.duration : 30 })
      if (s.didJustFinish) onFinish()
    })
  } else if (url !== next) {
    player.replace({ uri: next })
    setClock({ time: 0, duration: 30 })
  }
  url = next
  player.loop = loop
  player.setPlaybackRate(rate)
  player.play()
}
// Without sound the seconds are counted here, over the whole song
export function advance(by, duration) {
  const time = (clock.own ? clock.time : 0) + by
  if (time < duration) return setClock({ time, duration, own: true })
  setClock({ time: 0, duration, own: true })
  onFinish()
}
export const setRate = (rate) => player?.setPlaybackRate(rate)
export const setLoop = (loop) => { if (player) player.loop = loop }
export const position = () => clock
export const preview = (time) => setClock({ ...clock, time })
export const pause = () => player?.pause()
export const seek = (time) => {
  player?.seekTo(time)
  setClock({ ...clock, time })
}
