import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Easing, Image, Pressable, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { VideoView, useVideoPlayer } from 'expo-video'
import * as Haptics from 'expo-haptics'
import * as I from './icons'
import { LISTS, Mono, Round } from './parts'
import { position, preview, seek, useClock } from './store'
import { BLOOD, BRIGHT, CARD, DEEP, INK, LINE, PAPER, SOFT, clamp, fade, gradient, mix, pill, time } from './theme'
import { BOUNCY, Label, SMOOTH, SNAPPY, Tap, useDrag, useFrames, useSpring, useTr } from './ui'

const FILL = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }
const CENTER = { alignItems: 'center', justifyContent: 'center' }
const BARS = 36, LYRIC_ROW = 38
const turns = Array.from({ length: 17 }, (_, i) => i / 16)

const wave = (t) => {
  const u = (t - Math.floor(t)) * 2 - 1
  const y = 4 * u * (1 - Math.abs(u))
  return 0.775 * y + 0.225 * y * Math.abs(y)
}
const CURVES = [(n) => 0.95 + 0.18 * (1 - (n - 0.45) ** 2 * 2), (n) => 1.25 - n * 0.65, (n) => 1.12 - (n - 0.38) ** 2 * 2.2, (n) => 1.18 - (n - 0.58) ** 2 * 2.4]
const barHeight = (i, seed, eq) => {
  const n = i / (BARS - 1)
  const curve = CURVES[eq](n)
  return (0.32 + 0.17 * (wave(i * 0.17 + seed * 0.19) + 1) + 0.12 * (wave(i * 0.43 + 0.3) + 1)) * curve * 42
}
const near = (i, active) => (i <= active ? clamp(1 - (active - i) / 12, 0, 1) : 0)
const barColor = (i, active) => (i === active ? INK : i < active ? mix(BLOOD, BRIGHT, (i / (BARS - 1)) * 0.55) : fade(INK, 0.2))

const Canvas = memo(({ uri, playing }) => {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true
    p.muted = true
    p.audioMixingMode = 'mixWithOthers'
  })
  useEffect(() => { playing ? player.play() : player.pause() }, [playing, player])
  return <VideoView player={player} style={FILL} contentFit="cover" nativeControls={false} surfaceType="textureView" />
})

const Disc = memo(({ size, track }) => {
  const label = size * 0.43, pin = size * 0.055
  return (
    <>
      <I.Platter size={size} album={track.accent} />
      <View style={{ position: 'absolute', left: (size - label) / 2, top: (size - label) / 2, width: label, height: label, borderRadius: label / 2, overflow: 'hidden', backgroundColor: DEEP, borderWidth: 2, borderColor: fade(INK, 0.28) }}>
        <Image source={{ uri: track.cover }} style={{ width: label, height: label }} />
      </View>
      <View style={{ position: 'absolute', left: (size - pin) / 2, top: (size - pin) / 2, width: pin, height: pin, borderRadius: pin / 2, backgroundColor: PAPER, borderWidth: 2, borderColor: BLOOD }} />
    </>
  )
})
const VinylNative = memo(({ size, track, playing, pitch }) => {
  const turn = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (!playing) return
    let loop
    turn.stopAnimation((from) => {
      turn.setValue(from % 1)
      loop = Animated.loop(Animated.timing(turn, { toValue: (from % 1) + 1, duration: 360000 / 42 / pitch, easing: Easing.linear, useNativeDriver: true }))
      loop.start()
    })
    return () => loop?.stop()
  }, [playing, pitch])
  return <Animated.View style={{ width: size, height: size, transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}><Disc size={size} track={track} /></Animated.View>
})
const VinylFrames = memo(({ size, track, playing, pitch }) => {
  const s = useFrames(playing, pitch)
  return <View style={{ width: size, height: size, transform: [{ rotate: `${s * 42}deg` }] }}><Disc size={size} track={track} /></View>
})

const BarNative = memo(({ i, seed, eq, active, beat }) => {
  const h = clamp(barHeight(i, seed, eq), 6, 44), n = near(i, active)
  const scaleY = useMemo(() => beat.interpolate({ inputRange: turns, outputRange: turns.map((t) => 1 + (wave(t + i * 0.16) * 0.34 - 0.22) * n) }), [beat, i, n])
  return <Animated.View style={{ width: '100%', height: h, borderRadius: 3, backgroundColor: barColor(i, active), transform: n > 0 ? [{ scaleY }] : [] }} />
})
const BarPlain = memo(({ h, color }) => <View style={{ width: '100%', height: h, borderRadius: 3, backgroundColor: color }} />)
const Slot = memo(({ i, children }) => <Pressable style={{ flex: 1, height: 48, ...CENTER }} onPress={() => { Haptics.selectionAsync(); seek((i / (BARS - 1)) * (position().duration - 0.2)) }}>{children}</Pressable>)

const Bars = ({ children }) => {
  const { width } = useWindowDimensions(), bar = clamp(width - 40, 220, 520), from = useRef(0)
  const drag = useDrag((phase, x) => {
    if (phase === 'start') { from.current = position().time; return }
    const { duration } = position(), at = clamp(from.current + (x / bar) * duration, 0, duration - 0.2)
    phase === 'move' ? preview(at) : seek(phase === 'cancel' ? from.current : at)
  })
  return <View {...drag} style={{ height: 48, flexDirection: 'row', alignItems: 'center', gap: 3 }}>{children}</View>
}
const useActiveBar = () => useClock((c) => Math.floor(clamp(c.time / c.duration, 0, 1) * (BARS - 1)))
const WaveNative = memo(({ track, playing, pitch, eq }) => {
  const active = useActiveBar(), seed = track.id % 11
  const beat = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (!playing) return
    const loop = Animated.loop(Animated.timing(beat, { toValue: 1, duration: 1000 / (2.2 * 0.48 * (track.bpm / 96) * pitch), easing: Easing.linear, useNativeDriver: true }))
    loop.start()
    return () => loop.stop()
  }, [playing, track.bpm, pitch])
  return <Bars>{Array.from({ length: BARS }, (_, i) => <Slot key={i} i={i}><BarNative i={i} seed={seed} eq={eq} active={active} beat={beat} /></Slot>)}</Bars>
})
const WaveFrames = memo(({ track, playing, pitch, eq }) => {
  const active = useActiveBar(), seed = track.id % 11
  const phase = useFrames(playing, pitch) * 2.2 * 0.48 * (track.bpm / 96)
  return <Bars>{Array.from({ length: BARS }, (_, i) => <Slot key={i} i={i}><BarPlain h={clamp(barHeight(i, seed, eq) * (1 + (wave(phase + i * 0.16) * 0.34 - 0.22) * near(i, active)), 6, 44)} color={barColor(i, active)} /></Slot>)}</Bars>
})
const Times = memo(() => {
  const cur = useClock((c) => time(c.time)), total = useClock((c) => time(c.duration))
  const style = { fontFamily: 'monospace', fontVariant: ['tabular-nums'] }
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Label size={12} color={SOFT} style={style}>{cur}</Label><Label size={12} color={SOFT} style={style}>{total}</Label></View>
})

const lyricTime = (c, offset) => (c.own ? c.time : c.time + offset)
const useLine = (lyrics, offset) => useClock((c) => {
  let at = -1
  for (let i = 0; lyrics && i < lyrics.length && lyrics[i].time <= lyricTime(c, offset) + 0.28; i++) at = i
  return at
})
const Peek = memo(({ lyrics, offset, onPress }) => {
  const at = useLine(lyrics, offset), tr = useTr()
  return (
    <Tap dim={0.65} onPress={onPress} style={{ height: 24, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 3, height: 14, borderRadius: 1.5, backgroundColor: BLOOD }} />
      <Label lines={1} weight="500" color={at >= 0 ? mix(BRIGHT, INK, 0.55) : SOFT} style={{ flex: 1 }}>{at >= 0 ? lyrics[at].text : !lyrics ? tr('Loading lyrics...', 'Carregando letra...') : lyrics[0]?.text ?? tr('Tap to view lyrics', 'Toque para ver a letra')}</Label>
    </Tap>
  )
})
const LINE_LOOK = [1, 0.68, 0.48]
const Line = memo(({ l, i, far, onPress }) => (
  <Tap dim={0.55} onPress={() => onPress(l.time)} style={{ position: 'absolute', left: 16, right: 16, top: i * LYRIC_ROW, height: LYRIC_ROW, flexDirection: 'row', alignItems: 'center', gap: 10, opacity: far < 0 ? 0.36 : LINE_LOOK[far] ?? 0.28 }}>
    <View style={{ width: 3, height: far === 0 ? 22 : 0, borderRadius: 1.5, backgroundColor: BLOOD }} />
    <Label lines={2} size={far === 0 ? 18 : 15} line={far === 0 ? 21 : 18} weight={far === 0 ? '700' : '500'} color={far === 0 ? '#fff' : SOFT} style={{ flex: 1 }}>{l.text}</Label>
  </Tap>
))
const Lyrics = memo(({ track, lyrics, offset, onOffset, width, height }) => {
  const at = useLine(lyrics, offset), tr = useTr(), now = Math.max(at, 0), from = Math.max(now - 5, 0)
  const y = useSpring(height * 0.42 - now * LYRIC_ROW, { stiffness: 170, damping: 25 })
  const onPress = useCallback((line) => {
    Haptics.selectionAsync()
    const c = position(), rel = c.own ? line : line - offset
    if (rel >= 0 && rel <= c.duration - 0.2) seek(rel)
    else if (!c.own) onOffset(line - c.time)
  }, [offset])
  const box = { width, height, borderRadius: 20, overflow: 'hidden', backgroundColor: '#160C10', borderWidth: 1, borderColor: LINE, alignSelf: 'center' }
  if (!lyrics) return <View style={[box, CENTER, { padding: 24, gap: 10 }]}><I.Logo size={34} /><Label size={15} weight="600" color={INK}>{tr('Loading lyrics...', 'Carregando letra...')}</Label><Label size={12} color={SOFT}>{track.title} · {track.artist}</Label></View>
  if (!lyrics.length) return <View style={[box, CENTER, { padding: 28, gap: 10 }]}><Label anton size={24} color={INK}>INSTRUMENTAL</Label><Label size={14} line={20} color={SOFT} style={{ textAlign: 'center' }}>{track.verse}</Label></View>
  return (
    <View style={box}>
      <Animated.View style={{ height: lyrics.length * LYRIC_ROW, transform: [{ translateY: y }] }}>
        {lyrics.slice(from, now + 9).map((l, k) => <Line key={from + k} l={l} i={from + k} far={from + k - at} onPress={onPress} />)}
      </Animated.View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 36, pointerEvents: 'none', ...gradient(180, '#160C10', fade('#160C10', 0)) }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 36, pointerEvents: 'none', ...gradient(180, fade('#160C10', 0), '#160C10') }} />
    </View>
  )
})

const TABS = [[['Canvas', 'Canvas'], 3], [['Vinyl', 'Vinil'], 0], [['Cover', 'Capa'], 1], [['Lyrics', 'Letra'], 2]]
export const Player = memo(({ track, playing, liked, mode, frames, lyrics, height, from, playMode, audio, pitch, eq, hud, deckOpen, dispatch }) => {
  const tr = useTr(), slide = useRef(new Animated.Value(0)).current
  const swipe = useDrag((phase, x, speed) => {
    const reach = x + speed * 0.14
    if (phase === 'move' || phase === 'start') return slide.setValue(x)
    Animated.spring(slide, { toValue: 0, mass: 1, ...SNAPPY, useNativeDriver: true }).start()
    if (phase === 'lift' && Math.abs(reach) > 88) dispatch({ type: 'skip', by: reach < 0 ? 1 : -1 })
  })
  const lean = { transform: [{ translateX: slide }, { rotate: slide.interpolate({ inputRange: [-400, 400], outputRange: ['-12.8deg', '12.8deg'] }) }] }
  const { width } = useWindowDimensions(), edge = useSafeAreaInsets()
  const tabs = track.canvas ? TABS : TABS.slice(1), seg = track.canvas ? 52 : 56
  const video = mode === 3 && !!track.canvas, view = mode === 3 && !video ? 0 : mode
  const stage = clamp(width - 40, 260, 360), sleeve = clamp(stage * 0.64, 192, 232), disc = sleeve * 0.94, cover = clamp(stage * 0.86, 250, 308)
  const thumb = useSpring(Math.max(0, tabs.findIndex((t) => t[1] === view)) * seg, { stiffness: 360, damping: 29 })
  const heart = useSpring(liked ? 1.12 : 1, BOUNCY), big = useSpring(playing ? 1 : 0.95, SNAPPY)
  const arm = useSpring(playing ? 1 : 0, SMOOTH), zoom = useSpring(playing ? 1 : 0.92, { stiffness: 260, damping: 24 })
  const Vinyl = frames ? VinylFrames : VinylNative, Wave = frames ? WaveFrames : WaveNative
  // Without a known start of the preview, the first line tells it, and a tap on a line corrects it
  const first = lyrics?.[0]?.time ?? 0, guess = track.preview_offset >= 0 ? track.preview_offset : first > 2 && first < 24 ? first - 1.2 : 0
  const [fix, setFix] = useState({ id: 0, offset: 0 }), offset = fix.id === track.id ? fix.offset : guess
  const onOffset = useCallback((value) => setFix({ id: track.id, offset: value }), [track.id])
  const round = (size) => ({ width: size, height: size, borderRadius: size / 2, ...CENTER })
  return (
    <View style={{ height, backgroundColor: PAPER }}>
      {video ? (
        <>
          <Canvas key={track.id} uri={track.canvas} playing={playing} />
          <View style={[FILL, { backgroundColor: fade(PAPER, 0.24) }]} />
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 150, ...gradient(0, fade(PAPER, 0), fade(PAPER, 0.62)) }} />
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 410, ...gradient(180, fade(PAPER, 0), fade(PAPER, 0.95)) }} />
        </>
      ) : (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 480, overflow: 'hidden' }}>
          {!!track.cover && <Image source={{ uri: track.cover }} style={{ position: 'absolute', left: -16, top: -20, width: width + 32, height: 500, opacity: view === 2 ? 0.16 : 0.3 }} />}
          <View style={[FILL, gradient(180, fade(mix(mix(DEEP, track.deep, 0.45), PAPER, 0.62), 0.42), PAPER)]} />
        </View>
      )}
      <View style={{ flex: 1, paddingTop: edge.top + 10, paddingBottom: edge.bottom + 22, paddingHorizontal: 20, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Round label={tr('Minimize player', 'Minimizar player')} onPress={() => dispatch({ type: 'open', open: false })}><I.Down size={20} color={INK} /></Round>
          <View style={{ height: 34, padding: 3, flexDirection: 'row', alignItems: 'center', ...pill(false) }}>
            <Animated.View style={{ position: 'absolute', left: 3, top: 3, width: seg, height: 26, borderRadius: 13, ...gradient(140, BLOOD, DEEP), transform: [{ translateX: thumb }] }} />
            {tabs.map(([name, m]) => (
              <Tap key={m} dim={0.72} onPress={() => dispatch({ type: 'mode', mode: m })} style={{ width: seg, height: 26, ...CENTER }}><Label size={11.5} weight={m === view ? '700' : '500'} color={m === view ? '#fff' : SOFT}>{tr(...name)}</Label></Tap>
            ))}
          </View>
          <Round on={deckOpen} label={tr('Sound Deck', 'Mesa de som')} onPress={() => dispatch({ type: 'deck', open: true })}><I.Sliders size={16} color={INK} /></Round>
        </View>
        {from >= 0 ? (
          <Tap scale={0.95} onPress={() => dispatch({ type: 'queue', open: true })} style={{ alignSelf: 'center', marginTop: 10, height: 30, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 7, ...pill(false) }}><I.Queue size={14} color={BRIGHT} /><Label size={12} weight="600" color={INK}>{tr(...LISTS[from].title)} · {LISTS[from].items.length} {tr('tracks', 'faixas')}</Label></Tap>
        ) : hud && (
          <Tap onPress={() => dispatch({ type: 'deck', open: true })} style={{ alignSelf: 'center', marginTop: 10, height: 26, paddingHorizontal: 12, ...CENTER, ...pill(true) }}><Mono size={10} color="#fff">ENGINE hermes · REACT NATIVE 0.88</Mono></Tap>
        )}
        {video ? <View {...swipe} style={{ flex: 1 }} /> : view === 2 ? <Lyrics track={track} lyrics={lyrics} offset={offset} onOffset={onOffset} width={stage} height={cover + 24} /> : (
          <Animated.View {...swipe} style={[{ height: view === 0 ? sleeve + 24 : cover + 12, ...CENTER }, lean]}>
            {view === 0 ? (
              <View style={{ width: clamp(sleeve + disc * 0.56, 274, stage), height: sleeve, justifyContent: 'center' }}>
                <View style={{ position: 'absolute', right: 4, top: (sleeve - disc) / 2 }}><Vinyl size={disc} track={track} playing={playing} pitch={pitch} /></View>
                <View style={{ position: 'absolute', left: 0, top: 0, width: sleeve, height: sleeve, borderRadius: 14, overflow: 'hidden', backgroundColor: CARD, boxShadow: `0px 16px 28px ${fade(PAPER, 0.85)}` }}>{!!track.cover && <Image source={{ uri: track.cover }} style={{ width: sleeve, height: sleeve }} />}<View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 6, ...gradient(90, fade(INK, 0.2), fade(PAPER, 0)) }} /></View>
                <Animated.View style={{ position: 'absolute', right: 0, top: 0, transformOrigin: '67% 14%', transform: [{ rotate: arm.interpolate({ inputRange: [0, 1], outputRange: ['-24deg', '-4deg'] }) }] }}><I.Tonearm /></Animated.View>
              </View>
            ) : (
              <Animated.View style={{ width: cover, height: cover, borderRadius: 18, overflow: 'hidden', backgroundColor: CARD, boxShadow: `0px 18px 32px ${fade(PAPER, 0.82)}`, transform: [{ scale: zoom }] }}>{!!track.cover && <Image source={{ uri: track.cover }} style={{ width: cover, height: cover }} />}</Animated.View>
            )}
          </Animated.View>
        )}
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Label anton size={28} line={32} lines={2} color={INK} style={{ letterSpacing: 0.2 }}>{track.title}</Label>
              <Label line={18} lines={1} weight="500" color={SOFT}>{track.artist} · {track.album}</Label>
            </View>
            <Animated.View style={{ transform: [{ scale: heart }] }}><Tap scale={0.92} onPress={() => dispatch({ type: 'like', id: track.id })} style={{ width: 42, height: 42, ...CENTER, ...pill(liked) }}><I.Heart size={19} color={liked ? '#fff' : INK} on={liked} /></Tap></Animated.View>
          </View>
          {view !== 2 && <Peek lyrics={lyrics} offset={offset} onPress={() => dispatch({ type: 'mode', mode: 2 })} />}
        </View>
        <View style={{ gap: 8 }}><Wave track={track} playing={playing} pitch={pitch} eq={eq} /><Times /></View>
        <View style={{ height: 64, paddingHorizontal: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Tap scale={0.9} accessibilityLabel={tr('Shuffle or loop', 'Aleatório ou repetir')} onPress={() => dispatch({ type: 'playMode' })} style={[round(44), { gap: 3 }]}>{playMode === 2 ? <I.RepeatOne size={21} color={BRIGHT} /> : <I.Shuffle size={20} color={playMode ? BRIGHT : SOFT} />}{playMode > 0 && <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: BRIGHT }} />}</Tap>
          <Tap scale={0.9} onPress={() => dispatch({ type: 'skip', by: -1 })} style={round(48)}><I.Prev size={26} color={INK} /></Tap>
          <Animated.View style={{ transform: [{ scale: big }] }}><Tap scale={0.92} onPress={() => dispatch({ type: 'toggle' })} style={{ ...round(64), backgroundColor: BLOOD }}>{playing ? <I.Pause size={26} color="#fff" /> : <I.Play size={27} color="#fff" />}</Tap></Animated.View>
          <Tap scale={0.9} onPress={() => dispatch({ type: 'skip', by: 1 })} style={round(48)}><I.Next size={26} color={INK} /></Tap>
          <Tap scale={0.9} accessibilityLabel={tr('Toggle audio', 'Alternar áudio')} onPress={() => dispatch({ type: 'audio' })} style={{ ...round(44), backgroundColor: audio ? fade(BLOOD, 0.22) : 'transparent' }}><I.Volume size={20} color={audio ? BRIGHT : SOFT} on={audio} /></Tap>
        </View>
      </View>
    </View>
  )
})
