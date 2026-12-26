import { services } from 'blood-native'
import 'blood-native/entry'

const isWeb = typeof document !== 'undefined'

if (isWeb) {
  if (!document.getElementById('bloodify-anton')) {
    const link = document.createElement('link')
    link.id = 'bloodify-anton'
    link.rel = 'stylesheet'
    link.href = 'https://fonts.googleapis.com/css2?family=Anton&display=swap'
    document.head.appendChild(link)
  }
} else {
  try {
    const { StatusBar } = require('react-native')
    StatusBar.setBarStyle('light-content')
    if (StatusBar.setBackgroundColor) StatusBar.setBackgroundColor('transparent', false)
    if (StatusBar.setTranslucent) StatusBar.setTranslucent(true)
  } catch {}
}

let webPlayer = null
let nativePlayer = null
let nativeSub = null
let audioModeReady = false
let currentUrl = ''
let currentDuration = 30.0
const progressListeners = new Set()

function emitProgress(time, duration, playing, finished = false) {
  const dur = Number.isFinite(duration) && duration > 1 ? duration : currentDuration
  if (Number.isFinite(duration) && duration > 1) currentDuration = duration
  const payload = JSON.stringify({
    time: Math.max(0, Number(time) || 0),
    duration: dur,
    playing: Boolean(playing),
    finished: Boolean(finished),
  })
  for (const run of progressListeners) {
    try {
      run(payload)
    } catch {}
  }
}

function getExpoAudio() {
  if (isWeb) return null
  try {
    return require('expo-audio')
  } catch {
    return null
  }
}

async function ensureNativeAudioMode(ExpoAudio) {
  if (audioModeReady || !ExpoAudio?.setAudioModeAsync) return
  audioModeReady = true
  try {
    await ExpoAudio.setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    })
  } catch {}
}

function attachNativeProgress(player) {
  if (!player?.addListener) return
  if (nativeSub) {
    try {
      nativeSub.remove()
    } catch {}
    nativeSub = null
  }
  try {
    nativeSub = player.addListener('playbackStatusUpdate', (status) => {
      if (!status) return
      const t = Number(status.currentTime)
      const d = Number(status.duration)
      if (Number.isFinite(t)) {
        emitProgress(t, Number.isFinite(d) && d > 1 ? d : currentDuration, status.playing, Boolean(status.didJustFinish))
      }
    })
  } catch {}
}

services.add('fonts', {
  async load() {
    if (isWeb) return true
    try {
      await require('expo-font').loadAsync({ Anton: require('./assets/Anton.ttf') })
      return true
    } catch {
      return false
    }
  },
})

services.add('audio', {
  async play(url, rate, title, artist, album, cover) {
    if (!url) return { playing: false }
    const clampedRate = Math.max(0.5, Math.min(2.0, Number(rate) || 1.0))

    if (isWeb) {
      if (typeof Audio === 'undefined') return { playing: false, web: true }
      try {
        if (!webPlayer || currentUrl !== url) {
          if (webPlayer) {
            webPlayer.pause()
            webPlayer.src = ''
          }
          webPlayer = new Audio(url)
          webPlayer.crossOrigin = 'anonymous'
          webPlayer.loop = true
          currentUrl = url
          currentDuration = 30.0
          webPlayer.addEventListener('timeupdate', () => {
            if (!webPlayer) return
            emitProgress(webPlayer.currentTime, webPlayer.duration || 30.0, !webPlayer.paused)
          })
          webPlayer.addEventListener('loadedmetadata', () => {
            if (!webPlayer) return
            emitProgress(webPlayer.currentTime, webPlayer.duration || 30.0, !webPlayer.paused)
          })
        }
        webPlayer.playbackRate = clampedRate
        const p = webPlayer.play()
        if (p && typeof p.catch === 'function') p.catch(() => {})
        return { playing: true, web: true }
      } catch {
        return { playing: false, web: true }
      }
    }

    const ExpoAudio = getExpoAudio()
    if (!ExpoAudio?.createAudioPlayer) return { playing: false, native: false }
    try {
      await ensureNativeAudioMode(ExpoAudio)
      if (!nativePlayer) {
        nativePlayer = ExpoAudio.createAudioPlayer({ uri: url }, { updateInterval: 120 })
        nativePlayer.loop = true
        currentUrl = url
        currentDuration = 30.0
        attachNativeProgress(nativePlayer)
      } else if (currentUrl !== url) {
        nativePlayer.replace({ uri: url })
        nativePlayer.loop = true
        currentUrl = url
        currentDuration = 30.0
      }
      try {
        nativePlayer.setPlaybackRate(clampedRate)
      } catch {}
      nativePlayer.play()
      return { playing: true, native: true }
    } catch (e) {
      console.warn('Bloodify audio play error:', e?.message || e)
      return { playing: false, native: true }
    }
  },

  pause() {
    if (isWeb) {
      if (webPlayer) {
        try {
          webPlayer.pause()
        } catch {}
      }
      return { playing: false }
    }
    if (nativePlayer) {
      try {
        nativePlayer.pause()
      } catch {}
    }
    return { playing: false }
  },

  rate(value) {
    const clamped = Math.max(0.5, Math.min(2.0, Number(value) || 1.0))
    if (isWeb && webPlayer) {
      try {
        webPlayer.playbackRate = clamped
      } catch {}
    } else if (nativePlayer) {
      try {
        nativePlayer.setPlaybackRate(clamped)
      } catch {}
    }
    return { rate: clamped }
  },

  setLoop(enabled) {
    const flag = Boolean(enabled)
    if (isWeb && webPlayer) {
      try {
        webPlayer.loop = flag
      } catch {}
    } else if (nativePlayer) {
      try {
        nativePlayer.loop = flag
      } catch {}
    }
    return { loop: flag }
  },

  seek(seconds) {
    const raw = Math.max(0, Number(seconds) || 0)
    if (isWeb && webPlayer) {
      try {
        const dur = Number.isFinite(webPlayer.duration) && webPlayer.duration > 1 ? webPlayer.duration : currentDuration
        const target = Math.max(0, Math.min(dur - 0.15, raw))
        webPlayer.currentTime = target
        emitProgress(target, dur, !webPlayer.paused)
      } catch {}
    } else if (nativePlayer) {
      try {
        const d = Number(nativePlayer.duration)
        const dur = Number.isFinite(d) && d > 1 ? d : currentDuration
        const target = Math.max(0, Math.min(dur - 0.15, raw))
        nativePlayer.seekTo(target).catch?.(() => {})
        emitProgress(target, dur, nativePlayer.playing)
      } catch {}
    }
    return { ok: true }
  },

  addListener(_event, run) {
    progressListeners.add(run)
    return {
      remove() {
        progressListeners.delete(run)
      },
    }
  },
})

services.add('widget', {
  update(title, artist, album, cover, playing) {
    if (isWeb) return { ok: false, web: true }
    try {
      const { NativeModules } = require('react-native')
      if (NativeModules.BloodifyWidget?.update) {
        NativeModules.BloodifyWidget.update(
          String(title || 'Bloodify'),
          String(artist || ''),
          String(album || ''),
          String(cover || ''),
          Boolean(playing),
        )
        return { ok: true }
      }
    } catch {}
    return { ok: false }
  },

  pin() {
    if (isWeb) return { pinned: false, web: true }
    try {
      const { NativeModules } = require('react-native')
      if (NativeModules.BloodifyWidget?.requestPin) {
        NativeModules.BloodifyWidget.requestPin()
        return { pinned: true }
      }
    } catch {}
    return { pinned: false }
  },

  addListener(_event, run) {
    if (isWeb) return { remove() {} }
    try {
      const { DeviceEventEmitter } = require('react-native')
      return DeviceEventEmitter.addListener('BloodifyWidgetAction', (action) => {
        if (action) run(String(action))
      })
    } catch {
      return { remove() {} }
    }
  },
})

services.add('library', {
  load() {
    return require('./assets/library.json')
  },
})

services.add('engine', {
  info() {
    let s = globalThis.bloodNative?.stats
    if (!s && !isWeb) {
      try {
        s = require('blood-native').stats?.()
      } catch {}
    }
    if (!s) return { engine: 'native', steps: 0, commits: 0 }
    return {
      engine: String(s.engine || 'native'),
      steps: Number(s.steps || 0),
      commits: Number(s.commits || 0),
    }
  },
})
