import { memo, useState } from 'react'
import { Image, ScrollView, Switch, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import * as I from './icons'
import { CENTER, FEATURED, FILL, LISTS, Mono, Pill, Round, Row } from './parts'
import { BLOOD, BRIGHT, CARD, INK, LINE, PAPER, SOFT, clamp, fade, glass, gradient, pill, time } from './theme'
import { Label, Tap, useDrag, useTr } from './ui'

export const PlaylistScreen = memo(({ list, id, dispatch }) => {
  const { width } = useWindowDimensions(), edge = useSafeAreaInsets(), tr = useTr()
  const { title, sub, cover, items } = LISTS[list]
  return (
    <ScrollView style={{ flex: 1, backgroundColor: PAPER }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: edge.bottom + 158 }}>
      <View style={{ height: 290, overflow: 'hidden', backgroundColor: CARD }}>
        <Image source={{ uri: FEATURED[cover].cover }} style={{ position: 'absolute', width: clamp(width, 320, 640), height: 290 }} />
        <View style={[FILL, gradient(180, fade(PAPER, 0.18), PAPER)]} />
        <View style={{ paddingTop: edge.top + 10, paddingHorizontal: 20 }}><Tap scale={0.92} accessibilityLabel={tr('Back', 'Voltar')} onPress={() => dispatch({ type: 'list', list: -1 })} style={{ width: 38, height: 38, borderRadius: 19, ...CENTER, backgroundColor: fade(PAPER, 0.65) }}><I.Back size={20} color={INK} /></Tap></View>
        <View style={{ flex: 1, paddingHorizontal: 20, paddingBottom: 18, justifyContent: 'flex-end', gap: 6 }}>
          <Label anton size={38} line={42} color={INK}>{tr(...title)}</Label>
          <Label color={fade(INK, 0.8)}>{tr(...sub)} · {items.length} {tr('tracks', 'faixas')}</Label>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
            <Tap scale={0.96} onPress={() => dispatch({ type: 'playList', list, at: 0 })} style={{ height: 42, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 21, backgroundColor: BLOOD }}><I.Play size={16} color="#fff" /><Label size={14} weight="600" color="#fff">{tr('Play', 'Tocar')}</Label></Tap>
            <Tap scale={0.96} onPress={() => dispatch({ type: 'shuffleList', list, at: Math.floor(Math.random() * items.length) })} style={{ height: 42, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 8, ...pill(false) }}><I.Shuffle size={16} color={INK} /><Label size={14} weight="600" color={INK}>{tr('Shuffle', 'Aleatório')}</Label></Tap>
          </View>
        </View>
      </View>
      <View style={{ paddingHorizontal: 20, paddingTop: 6 }}>
        {items.map((n, i) => <Row key={n} t={FEATURED[n]} height={68} art={48} line={i > 0} current={FEATURED[n].id === id} onPress={() => dispatch({ type: 'playList', list, at: i })} end={<Mono>{time(FEATURED[n].duration)}</Mono>} />)}
      </View>
    </ScrollView>
  )
})

const Sheet = ({ gap, children }) => <ScrollView style={{ flex: 1, backgroundColor: PAPER }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: useSafeAreaInsets().bottom + 24, gap }}>{children}</ScrollView>
export const QueueSheet = memo(({ list, id, dispatch }) => {
  const tr = useTr(), { title, items } = LISTS[list]
  return (
    <Sheet gap={14}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, gap: 2 }}><Label anton size={32} line={36} color={INK}>{tr(...title)}</Label><Label color={SOFT}>{items.length} {tr('tracks in playlist', 'faixas na playlist')}</Label></View>
        <Round label={tr('Close queue', 'Fechar fila')} onPress={() => dispatch({ type: 'queue', open: false })}><I.Close size={16} color={INK} /></Round>
      </View>
      <View style={{ gap: 2 }}>
        {items.map((n, i) => <Row key={n} t={FEATURED[n]} number={i + 1} wide={28} line={i > 0} current={FEATURED[n].id === id} onPress={() => dispatch({ type: 'playList', list, at: i })} end={FEATURED[n].id === id && <I.Play size={15} color={BLOOD} />} />)}
      </View>
    </Sheet>
  )
})

const Block = ({ gap = 12, title, end, children }) => (
  <View style={{ padding: 16, gap, ...glass(16) }}>
    {!!title && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Label anton size={20} line={24} color={INK}>{title}</Label>{end}</View>}
    {children}
  </View>
)
const Option = ({ title, sub, on, onChange }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
    <View style={{ flex: 1, gap: 2 }}><Label size={15} weight="600" color={INK}>{title}</Label>{!!sub && <Label size={12} color={SOFT}>{sub}</Label>}</View>
    <Switch value={on} onValueChange={onChange} trackColor={{ true: BLOOD }} thumbColor="#fff" />
  </View>
)
const Pitch = memo(({ pitch, dispatch }) => {
  const { width } = useWindowDimensions(), bar = clamp(width - 72, 200, 440), at = clamp((pitch - 0.75) / 0.75, 0, 1) * bar
  const [from, setFrom] = useState(pitch)
  const drag = useDrag((phase, x) => (phase === 'start' ? setFrom(pitch) : phase !== 'cancel' && dispatch({ type: 'pitch', pitch: from + (x / bar) * 0.75, quiet: true })))
  return (
    <View {...drag} style={{ height: 32 }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 13, height: 6, borderRadius: 3, backgroundColor: LINE }} />
      <View style={{ position: 'absolute', left: 0, top: 13, width: clamp(at, 8, bar), height: 6, borderRadius: 3, backgroundColor: BLOOD }} />
      <View style={{ position: 'absolute', left: clamp(at - 12, 0, bar - 24), top: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: INK, borderWidth: 2, borderColor: BLOOD }} />
    </View>
  )
})
const EQS = [['Studio', 'Estúdio'], ['Bass', 'Grave'], ['Lo-Fi', 'Lo-Fi'], ['Vocal', 'Voz']]
export const DeckSheet = memo(({ track, pitch, eq, audio, hud, dispatch }) => {
  const tr = useTr()
  return (
    <Sheet gap={20}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, gap: 2 }}><Label anton size={36} line={40} color={INK}>{tr('SOUND DECK', 'MESA DE SOM')}</Label><Label size={14} color={SOFT}>{track.title} · {track.artist}</Label></View>
        <Round label={tr('Close sound deck', 'Fechar mesa de som')} onPress={() => dispatch({ type: 'deck', open: false })}><I.Close size={16} color={INK} /></Round>
      </View>
      <View style={{ padding: 14, gap: 14, flexDirection: 'row', alignItems: 'center', ...glass(16) }}>
        <View style={{ width: 72, height: 72, borderRadius: 10, overflow: 'hidden', backgroundColor: CARD }}>{!!track.cover && <Image source={{ uri: track.cover }} style={{ width: 72, height: 72 }} />}</View>
        <View style={{ flex: 1, gap: 4 }}><Label size={14} line={20} weight="500" color={INK}>{track.verse}</Label><Mono size={11} color={BRIGHT}>{track.album} · {track.year} · {track.bpm} BPM</Mono></View>
      </View>
      <Block title={tr('ROTATION', 'ROTAÇÃO')} end={<Mono size={13} color={BRIGHT}>{pitch.toFixed(1)}x · {Math.round(33.3 * pitch)} RPM</Mono>}>
        <Pitch pitch={pitch} dispatch={dispatch} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[['0.85x', 0.85, pitch < 0.9], ['33 RPM', 1, pitch >= 0.95 && pitch <= 1.05], ['45 RPM', 1.35, pitch > 1.25]].map(([name, value, on]) => <Pill key={name} mono on={on} height={36} wide={0} scale={0.96} onPress={() => dispatch({ type: 'pitch', pitch: value })} style={{ flex: 1 }}>{name}</Pill>)}
        </View>
      </Block>
      <Block title={tr('EQUALIZER', 'EQUALIZADOR')}>
        <View style={{ flexDirection: 'row', gap: 8 }}>{EQS.map((name, i) => <Pill key={i} on={i === eq} size={13} height={38} wide={0} scale={0.96} onPress={() => dispatch({ type: 'eq', eq: i })} style={{ flex: 1 }}>{tr(...name)}</Pill>)}</View>
      </Block>
      <Block gap={16}>
        <Option title={tr('Audio playback', 'Áudio ativo')} sub={tr('Native playback via expo-audio', 'Reprodução nativa com expo-audio')} on={audio} onChange={() => dispatch({ type: 'audio' })} />
        <Option title={tr('Show player telemetry', 'Mostrar telemetria no player')} on={hud} onChange={(on) => dispatch({ type: 'hud', on })} />
      </Block>
    </Sheet>
  )
})

const Stat = ({ name, value }) => <View style={{ flex: 1, padding: 10, gap: 2, borderRadius: 10, backgroundColor: PAPER, borderWidth: 1, borderColor: LINE }}><Label size={11} color={SOFT}>{name}</Label><Label anton size={20} line={24} color={INK}>{value}</Label></View>
const RULE = { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderColor: LINE }
export const LibraryPage = memo(({ id, tracks, likes, pt, hud, dispatch }) => {
  const edge = useSafeAreaInsets(), tr = useTr()
  const liked = likes.map((x) => tracks.findIndex((t) => t.id === x)).filter((i) => i >= 0)
  return (
    <ScrollView style={{ flex: 1, backgroundColor: PAPER }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: edge.top + 12, paddingBottom: edge.bottom + 158, gap: 22 }}>
      <View style={{ paddingHorizontal: 20, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}><Label anton size={44} line={48} color={INK}>{tr('LIBRARY', 'BIBLIOTECA')}</Label><Mono color={BLOOD} style={{ marginBottom: 6 }}>{likes.length} {tr('liked', 'curtidas')}</Mono></View>
      <View style={{ gap: 10 }}>
        <Label size={17} weight="600" color={INK} style={{ paddingHorizontal: 20 }}>{tr('Your Playlists', 'Suas Playlists')}</Label>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ height: 152 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
          {LISTS.map((l, i) => (
            <Tap key={i} scale={0.97} onPress={() => dispatch({ type: 'list', list: i })} style={{ width: 132, height: 148, borderRadius: 12, overflow: 'hidden', backgroundColor: CARD }}>
              <Image source={{ uri: FEATURED[l.cover].cover }} style={{ position: 'absolute', width: 132, height: 148 }} />
              <View style={[FILL, { top: 36 }, gradient(180, fade(PAPER, 0), fade(PAPER, 0.92))]} />
              <View style={{ flex: 1, padding: 10, justifyContent: 'flex-end' }}><Label anton size={17} line={20} lines={2} color={INK}>{tr(...l.title)}</Label></View>
            </Tap>
          ))}
        </ScrollView>
      </View>
      <View style={{ paddingHorizontal: 20, gap: 6 }}>
        <Label size={17} weight="600" color={INK} style={{ marginBottom: 4 }}>{tr('Liked Songs', 'Curtidas')}</Label>
        {liked.length === 0 && <View style={{ padding: 16, gap: 4, ...glass(14) }}><Label size={15} weight="600" color={INK}>{tr('No liked songs yet', 'Nenhuma música curtida')}</Label><Label color={SOFT}>{tr('Tap the heart in the player to save tracks here.', 'Toque no coração no player para salvar discos aqui.')}</Label></View>}
        {liked.map((at, i) => <Row key={tracks[at].id} t={tracks[at]} line={i > 0} current={tracks[at].id === id} onPress={() => dispatch({ type: 'play', queue: tracks, at })} end={<I.Heart size={17} color={BLOOD} on />} />)}
      </View>
      <View style={{ paddingHorizontal: 20 }}>
        <Block>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><I.Logo size={24} /><Label anton size={22} line={26} color={INK}>REACT NATIVE</Label></View>
            <Label anton size={18} color={BLOOD}>100% REACT</Label>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}><Stat name="Engine" value="hermes" /><Stat name={tr('Tracks', 'Faixas')} value={tracks.length} /><Stat name="Version" value="0.88" /></View>
          <View style={{ ...RULE, paddingTop: 8 }}>
            <Label size={14} weight="600" color={INK}>{tr('Language', 'Idioma')}</Label>
            <View style={{ flexDirection: 'row', gap: 6 }}><Pill on={!pt} height={30} wide={12} scale={0.94} onPress={() => dispatch({ type: 'lang', pt: false })}>English</Pill><Pill on={pt} height={30} wide={12} scale={0.94} onPress={() => dispatch({ type: 'lang', pt: true })}>Português</Pill></View>
          </View>
          <Option title={tr('Player telemetry badge', 'Telemetria no topo do player')} on={hud} onChange={(on) => dispatch({ type: 'hud', on })} />
          <View style={{ ...RULE, paddingTop: 10 }}>
            <View style={{ flex: 1, gap: 2, marginRight: 12 }}><Label size={14} weight="600" color={INK}>{tr('Home Screen Widget', 'Widget na Tela Inicial')}</Label><Label size={12} color={SOFT}>{tr('Responsive cover & controls for every size', 'Capa e controles responsivos para vários tamanhos')}</Label></View>
            <Pill on height={36} size={13} scale={0.94} onPress={() => dispatch({ type: 'pin' })}>{tr('Pin', 'Fixar')}</Pill>
          </View>
        </Block>
      </View>
    </ScrollView>
  )
})
