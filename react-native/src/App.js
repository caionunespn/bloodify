import { memo, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Animated, BackHandler, DeviceEventEmitter, Image, Linking, NativeModules, ScrollView, StatusBar, TextInput, View, useWindowDimensions } from 'react-native'
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import { ScreenStack, ScreenStackItem } from 'react-native-screens'
import { useFonts } from 'expo-font'
import * as Haptics from 'expo-haptics'
import * as I from './icons'
import { load, save } from './disk'
import { Player } from './player'
import { CENTER, Chips, FEATURED, FILL, LISTS, Mono, Pill, Round, Row, useGenre } from './parts'
import { DeckSheet, LibraryPage, PlaylistScreen, QueueSheet } from './sheets'
import { advance, pause, play, position, seek, setLoop, setOnFinish, setRate, useClock } from './store'
import { BLOOD, BRIGHT, CARD, DEEP, INK, LINE, PAPER, SOFT, DIM, VINYL, clamp, fade, gradient, mix, time } from './theme'
import { Label, Lang, SNAPPY, Tap, useDrag, useSpring, useTr } from './ui'
import { fold, inGenre, isSong, readLibrary, searchCatalog, searchTerm, withKey } from './library'

const SHELVES = { gold: [0, 1, 2, 3, 5, 6, 8, 9, 13, 14], rap: [4, 18, 19, 10, 11, 25], mix: [7, 16, 21, 30, 31, 12, 22, 23, 24, 26, 27] }

// from is the playlist that plays, and list the one that is open. playMode: 0 = normal, 1 = shuffle, 2 = loop the track
const start = {
  tracks: FEATURED, queue: FEATURED, at: 0, playing: true, open: false, mode: 3, tab: 0, likes: load('likes', [1, 2, 3, 4, 17, 18]), frames: false,
  pt: load('lang', false), list: -1, from: -1, queueOpen: false, deckOpen: false, playMode: 0, audio: true, pitch: 1, eq: 0, hud: false, dismissed: false,
}
const go = (s, queue, at, more) => ({ ...s, queue, at, playing: true, dismissed: false, mode: s.mode === 3 && !queue[at].canvas ? 0 : s.mode, ...more })
const songs = (list) => LISTS[list].items.map((i) => FEATURED[i])
function reduce(s, m) {
  switch (m.type) {
    case 'play': return go(s, m.queue ?? FEATURED, m.at, { from: -1, open: m.open ?? s.open })
    case 'playList': return go(s, songs(m.list), m.at, { from: m.list, open: true, queueOpen: false })
    case 'shuffleList': return go(s, songs(m.list), m.at, { from: m.list, open: true, playMode: 1 })
    case 'skip': {
      const n = s.queue.length, by = m.by > 0 && s.playMode === 1 ? 5 : m.by
      return go(s, s.queue, (s.at + by + n) % n)
    }
    case 'toggle': return { ...s, playing: !s.playing, dismissed: false }
    case 'dismiss': return { ...s, playing: false, dismissed: true }
    case 'open': return { ...s, open: m.open, dismissed: m.open ? false : s.dismissed, deckOpen: m.open && s.deckOpen, queueOpen: m.open && s.queueOpen }
    case 'queue': return { ...s, queueOpen: m.open }
    case 'deck': return { ...s, deckOpen: m.open }
    case 'list': return { ...s, list: m.list }
    case 'mode': return { ...s, mode: m.mode }
    case 'playMode': return { ...s, playMode: (s.playMode + 1) % 3 }
    case 'audio': return { ...s, audio: !s.audio }
    case 'pitch': return { ...s, pitch: clamp(m.pitch, 0.75, 1.5) }
    case 'eq': return { ...s, eq: m.eq }
    case 'hud': return { ...s, hud: m.on }
    case 'lang': return { ...s, pt: m.pt }
    case 'library': {
      const known = [...FEATURED, ...m.saved]
      return { ...s, tracks: [...known, ...readLibrary(m.text, known)] }
    }
    case 'sound': {
      const take = (t) => (t.id === m.id ? { ...t, cover: m.cover, preview: m.preview } : t)
      return { ...s, queue: s.queue.map(take), tracks: s.tracks.map(take) }
    }
    case 'tab': return { ...s, tab: m.tab, list: -1 }
    case 'frames': return { ...s, frames: !s.frames }
    case 'like': return { ...s, likes: s.likes.includes(m.id) ? s.likes.filter((x) => x !== m.id) : [...s.likes, m.id] }
    default: return s
  }
}
const select = () => Haptics.selectionAsync(), light = () => Haptics.impactAsync('light'), medium = () => Haptics.impactAsync('medium')
const BUZZ = { play: light, playList: light, shuffleList: light, skip: light, open: light, queue: light, deck: light, like: light, toggle: medium, dismiss: medium, pin: medium, tab: select, list: select, mode: select, playMode: select, audio: select, pitch: select, eq: select, hud: select, lang: select }

const Tile = memo(({ i, dispatch }) => {
  const tr = useTr()
  return (
    <Tap scale={0.97} onPress={() => dispatch({ type: 'list', list: i })} style={{ flex: 1, height: 54, borderRadius: 10, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#181114' }}>
      <Image source={{ uri: FEATURED[LISTS[i].cover].cover }} style={{ width: 54, height: 54 }} />
      <Label size={12.5} line={15.5} lines={2} weight="600" color={INK} style={{ flex: 1, paddingRight: 8 }}>{tr(...LISTS[i].title)}</Label>
    </Tap>
  )
})
const Banner = memo(({ image, title, sub, cta, width, onPress }) => (
  <Tap scale={0.98} onPress={onPress} style={{ marginHorizontal: 20, height: 158, borderRadius: 16, overflow: 'hidden', backgroundColor: CARD, borderWidth: 1, borderColor: fade(BLOOD, 0.32) }}>
    <Image source={image} style={{ position: 'absolute', width, height: 158 }} />
    <View style={[FILL, gradient(90, fade(PAPER, 0.76), fade(PAPER, 0.14))]} />
    <View style={{ flex: 1, padding: 16, justifyContent: 'space-between' }}>
      <View style={{ width: width * 0.64, gap: 4 }}>
        <Label anton size={28} line={31} lines={1} color={INK}>{title}</Label>
        <Label size={12.5} line={16.5} lines={2} color={fade(INK, 0.82)}>{sub}</Label>
      </View>
      <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 15, borderRadius: 17, backgroundColor: BLOOD }}><I.Play size={12} color="#fff" /><Label size={12.5} weight="700" color="#fff">{cta}</Label></View>
    </View>
  </Tap>
))
const Card = memo(({ at, current, size, dispatch }) => {
  const t = FEATURED[at]
  return (
    <Tap scale={0.97} onPress={() => dispatch({ type: 'play', at })} style={{ width: size, gap: 7 }}>
      <View style={{ width: size, height: size, borderRadius: 10, overflow: 'hidden', backgroundColor: CARD, borderWidth: current ? 2 : 0, borderColor: BLOOD }}><Image source={{ uri: t.cover }} style={{ width: size, height: size }} /></View>
      <View style={{ gap: 2 }}><Label size={13.5} lines={1} weight="600" color={current ? BRIGHT : INK}>{t.title}</Label><Label size={11.5} lines={1} color={SOFT}>{t.artist} · {t.year}</Label></View>
    </Tap>
  )
})
const Heading = memo(({ children }) => <Label anton size={24} line={28} color={INK} style={{ paddingHorizontal: 20 }}>{children}</Label>)
const Shelf = memo(({ title, items, id, dispatch }) => (
  <View style={{ gap: 10 }}>
    <Heading>{title}</Heading>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ height: 202 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
      {items.map((at) => <Card key={at} at={at} size={144} current={FEATURED[at].id === id} dispatch={dispatch} />)}
    </ScrollView>
  </View>
))
const HeartRow = memo(({ at, current, liked, dispatch }) => (
  <Row t={FEATURED[at]} height={60} art={50} line={false} current={current} onPress={() => dispatch({ type: 'play', at, open: true })}
    end={<Tap scale={0.88} onPress={() => dispatch({ type: 'like', id: FEATURED[at].id })} style={{ width: 36, height: 36, ...CENTER }}><I.Heart size={18} color={liked ? BLOOD : SOFT} on={liked} /></Tap>} />
))
const Filtered = memo(({ genre, id, dispatch }) => {
  const { width } = useWindowDimensions(), size = clamp((width - 50) / 2, 130, 280), name = useGenre()
  return (
    <View style={{ paddingHorizontal: 20, gap: 12 }}>
      <Label anton size={28} line={32} color={INK}>{name(genre)}</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{FEATURED.map((t, at) => inGenre(t, genre) && <Card key={t.id} at={at} size={size} current={t.id === id} dispatch={dispatch} />)}</View>
    </View>
  )
})

const HomePage = memo(({ id, likes, frames, audio, dispatch }) => {
  const { width } = useWindowDimensions(), edge = useSafeAreaInsets(), full = clamp(width - 40, 260, 600), tr = useTr()
  const [filter, setFilter] = useState(0)
  return (
    <ScrollView style={{ flex: 1, backgroundColor: PAPER }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: edge.top + 12, paddingBottom: edge.bottom + 158, gap: 22 }}>
      <View style={{ paddingHorizontal: 20, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Tap onLongPress={() => dispatch({ type: 'frames' })} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><I.Logo size={28} /><Label anton size={28} line={32} color={INK} style={{ letterSpacing: 0.5 }}>{frames ? 'RN QUADROS' : 'RN NATIVO'}</Label></Tap>
          <Round on={audio} label={tr('Toggle audio', 'Alternar áudio')} onPress={() => dispatch({ type: 'audio' })}><I.Volume size={17} color={audio ? '#fff' : SOFT} on={audio} /></Round>
        </View>
        <Chips on={filter} onPick={setFilter} />
      </View>
      <View style={{ paddingHorizontal: 20, gap: 8 }}>{[0, 2, 4].map((i) => <View key={i} style={{ flexDirection: 'row', gap: 8 }}><Tile i={i} dispatch={dispatch} /><Tile i={i + 1} dispatch={dispatch} /></View>)}</View>
      {filter > 0 ? <Filtered genre={filter} id={id} dispatch={dispatch} /> : (
        <>
          <Banner image={require('../assets/banner_gold.jpg')} title={tr('GOLD SESSIONS', 'SESSÕES DE OURO')} sub={tr('Analog Brazilian classics · Vinyl Edition', 'Clássicos brasileiros analógicos · Edição Vinil')} cta={tr('Play', 'Tocar')} width={full} onPress={() => dispatch({ type: 'playList', list: 0, at: 0 })} />
          <View style={{ paddingHorizontal: 20, gap: 4 }}>
            <Label anton size={24} line={28} color={INK} style={{ marginBottom: 4 }}>{tr('On Repeat', 'Não sai do seu fone')}</Label>
            {[0, 2, 17].map((at) => <HeartRow key={at} at={at} current={FEATURED[at].id === id} liked={likes.includes(FEATURED[at].id)} dispatch={dispatch} />)}
          </View>
          <View style={{ gap: 10 }}>
            <Heading>{tr('Curated Playlists', 'Playlists Brasileiras')}</Heading>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ height: 184 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
              {LISTS.map((l, i) => (
                <Tap key={i} scale={0.97} onPress={() => dispatch({ type: 'list', list: i })} style={{ width: 152, height: 180, borderRadius: 14, overflow: 'hidden', backgroundColor: CARD }}>
                  <Image source={{ uri: FEATURED[l.cover].cover }} style={{ position: 'absolute', width: 152, height: 180 }} />
                  <View style={[FILL, { top: 44 }, gradient(180, fade(PAPER, 0), fade(PAPER, 0.92))]} />
                  <View style={{ flex: 1, padding: 12, justifyContent: 'flex-end', gap: 2 }}><Label anton size={19} line={22} lines={1} color={INK}>{tr(...l.title)}</Label><Label size={11} line={14} lines={2} color={fade(INK, 0.76)}>{tr(...l.sub)}</Label></View>
                </Tap>
              ))}
            </ScrollView>
          </View>
          <Banner image={require('../assets/banner_midnight.jpg')} title={tr('MIDNIGHT SOUL', 'ALMA DA MADRUGADA')} sub={tr('Warm tubes, acoustic strings & late grooves', 'Cordas acústicas, válvulas e grooves noturnos')} cta={tr('Listen', 'Ouvir')} width={full} onPress={() => dispatch({ type: 'list', list: 4 })} />
          <Shelf title={tr('Golden Classics', 'Clássicos de Ouro')} items={SHELVES.gold} id={id} dispatch={dispatch} />
          <Tap scale={0.98} onPress={() => dispatch({ type: 'play', at: 17, open: true })} style={{ marginHorizontal: 20, height: 148, borderRadius: 16, overflow: 'hidden', backgroundColor: CARD, borderWidth: 1, borderColor: LINE }}>
            <Image source={{ uri: FEATURED[17].cover }} style={{ position: 'absolute', top: -34, width: full, height: 240 }} />
            <View style={[FILL, gradient(175, fade(PAPER, 0.14), fade(PAPER, 0.9))]} />
            <View style={{ flex: 1, padding: 16, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <View style={{ flex: 1, gap: 3 }}><Label anton size={28} line={32} color={INK}>ÁGUAS DE MARÇO</Label><Label color={fade(INK, 0.84)} weight="500">Elis Regina & Tom Jobim · 1974</Label></View>
              <View style={{ height: 36, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 18, backgroundColor: BLOOD }}><I.Play size={13} color="#fff" /><Label weight="600" color="#fff">{tr('Play', 'Tocar')}</Label></View>
            </View>
          </Tap>
          <Shelf title={tr('Rap & Poetry', 'Rap & Poesia')} items={SHELVES.rap} id={id} dispatch={dispatch} />
          <Shelf title="Samba, Bahia & Rock" items={SHELVES.mix} id={id} dispatch={dispatch} />
        </>
      )}
    </ScrollView>
  )
})

const appleUrl = (term) => `https://itunes.apple.com/search?country=BR&media=music&entity=song&limit=100&term=${encodeURIComponent(term)}`
const song = (r) => withKey({
  id: r.trackId, title: r.trackName, artist: r.artistName, album: r.collectionName ?? '', year: Number(r.releaseDate?.slice(0, 4)) || 0, duration: Math.floor(r.trackTimeMillis / 1000), bpm: 104,
  cover: r.artworkUrl100.replace('100x100bb', '600x600bb'), preview: r.previewUrl, canvas: '', preview_offset: -1, accent: '#E8233F', deep: '#450B16',
})
const GENRE_CARDS = [[['MPB', 'MPB'], 3], [['SAMBA', 'SAMBA'], 1], [['BR RAP', 'RAP BR'], 4], [['SOUL', 'SOUL'], 0], [['BR ROCK', 'ROCK BR'], 12], [['AFRO & INDIE', 'AFRO & INDIE'], 7]]
const GenreCard = memo(({ title, at, onPress }) => (
  <Tap scale={0.96} onPress={onPress} style={{ flex: 1, height: 92, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: LINE, ...gradient(100, mix(DEEP, PAPER, 0.45), CARD) }}>
    <View style={{ position: 'absolute', right: -30, top: 1, width: 88, height: 88, borderRadius: 44, ...CENTER, backgroundColor: VINYL, borderWidth: 1, borderColor: fade(INK, 0.2) }}>
      <View style={{ width: 68, height: 68, borderRadius: 34, ...CENTER, borderWidth: 1, borderColor: fade(INK, 0.12) }}><Image source={{ uri: FEATURED[at].cover }} style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: BLOOD }} /></View>
    </View>
    <View style={{ flex: 1, padding: 13, paddingRight: 62, justifyContent: 'flex-end' }}><Label anton size={21} line={25} lines={2} color={INK}>{title}</Label></View>
  </Tap>
))
// Its props stay the same between two letters, so a song that stays where it is does not render again
const Hit = memo(({ t, i, current, pick }) => <Row t={t} number={i + 1} line={i > 0} current={current} onPress={() => pick(i)} end={<Mono>{time(t.duration)}</Mono>} />)
const Note = ({ title, sub }) => <View style={{ padding: 36, alignItems: 'center', gap: 8 }}><Label size={sub ? 16 : 15} weight={sub ? '600' : undefined} color={sub ? INK : SOFT} style={{ textAlign: 'center' }}>{title}</Label>{!!sub && <Label color={SOFT} style={{ textAlign: 'center' }}>{sub}</Label>}</View>
// The search stays when another tab is opened
let kept = { query: '', genre: 0 }
const SearchPage = memo(({ id, tracks, dispatch }) => {
  const edge = useSafeAreaInsets(), tr = useTr()
  const [{ query, genre }, setAsk] = useState(kept), [shown, setShown] = useState(40), [focus, setFocus] = useState(false)
  // The term that has its answer from Apple
  const [found, setFound] = useState({ term: '', songs: [], failed: false })
  const ask = useCallback((next) => { kept = next; setAsk(next); setShown(40) }, [])
  const pickGenre = useCallback((g) => { select(); ask({ query: g ? '' : kept.query, genre: g }) }, [ask])
  const term = searchTerm(query, genre)
  const local = useMemo(() => searchCatalog(tracks, query, genre), [tracks, query, genre])
  useEffect(() => {
    if (!term) return
    const stop = new AbortController()
    const id = setTimeout(() => {
      fetch(appleUrl(term), { signal: stop.signal })
        .then((r) => r.json()).then((r) => setFound({ term, songs: r.results.filter((x) => x.trackId && x.previewUrl).map(song), failed: false })).catch(() => { if (!stop.signal.aborted) setFound({ term, songs: [], failed: true }) })
    }, 450)
    return () => { clearTimeout(id); stop.abort() }
  }, [term])
  const hits = useMemo(() => {
    if (found.term !== term || !found.songs.length) return local
    const out = local.slice()
    for (const x of found.songs) {
      const name = fold(`${x.title} ${x.artist}`), at = out.findIndex((t) => isSong(t, name))
      if (at < 0) out.push(x)
      else if (!out[at].preview) out[at] = { ...out[at], cover: x.cover, preview: x.preview }
    }
    return out
  }, [local, found, term])
  const latest = useRef(hits)
  latest.current = hits
  const pick = useCallback((at) => dispatch({ type: 'play', queue: latest.current, at }), [dispatch])
  return (
    <ScrollView style={{ flex: 1, backgroundColor: PAPER }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: edge.top + 12, paddingBottom: edge.bottom + 158, gap: 14 }}>
      <View style={{ paddingHorizontal: 20, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}><Label anton size={44} line={48} color={INK}>{tr('SEARCH', 'BUSCAR')}</Label><Mono color={BLOOD} style={{ marginBottom: 6 }}>{hits.length} {tr('tracks', 'faixas')}</Mono></View>
        <View style={{ height: 48, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 10, backgroundColor: INK, borderWidth: 2, borderColor: focus ? BLOOD : INK }}>
          <I.Glass size={18} color={PAPER} />
          <TextInput value={query} onChangeText={(text) => ask({ query: text, genre: 0 })} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} returnKeyType="search" selectionColor={BLOOD} placeholder={tr('What do you want to listen to?', 'O que você quer ouvir?')} placeholderTextColor={DIM} style={{ flex: 1, height: 44, fontSize: 15, fontWeight: '600', color: PAPER }} />
          {!!query && <Tap scale={0.92} accessibilityLabel={tr('Clear search', 'Limpar busca')} onPress={() => ask({ query: '', genre: 0 })} style={{ width: 26, height: 26, borderRadius: 13, ...CENTER, backgroundColor: fade(PAPER, 0.16) }}><I.Close size={12} color={PAPER} /></Tap>}
        </View>
      </View>
      {!query && !genre ? (
        <View style={{ paddingHorizontal: 20, gap: 10 }}>
          <Label size={16} weight="700" color={INK} style={{ marginBottom: 2 }}>{tr('Browse all', 'Navegar por estilo')}</Label>
          {[0, 2, 4].map((i) => <View key={i} style={{ flexDirection: 'row', gap: 10 }}>{[i, i + 1].map((k) => <GenreCard key={k} title={tr(...GENRE_CARDS[k][0])} at={GENRE_CARDS[k][1]} onPress={() => pickGenre(k + 1)} />)}</View>)}
        </View>
      ) : <Chips on={genre} onPick={pickGenre} height={38} pad={20} />}
      {hits.length > 0 ? (
        <View style={{ paddingHorizontal: 20 }}>
          <Label size={16} weight="700" color={INK} style={{ marginBottom: 6 }}>{tr('Songs', 'Músicas')}</Label>
          {hits.slice(0, shown).map((t, i) => <Hit key={t.id} t={t} i={i} current={t.id === id} pick={pick} />)}
          {hits.length > shown && <View style={{ paddingTop: 14, alignItems: 'center' }}><Pill on={false} height={40} wide={22} size={13} onPress={() => { light(); setShown(shown + 40) }}>{tr('Load more tracks', 'Carregar mais faixas')}</Pill></View>}
        </View>
      ) : term && found.term !== term ? <Note title={tr('Searching...', 'Buscando...')} />
        : term && found.failed ? <Note title={tr('Could not search. Check your connection.', 'Não deu para buscar. Confira sua conexão.')} />
          : <Note title={tr('No results found', 'Nada encontrado')} sub={tr('Try searching another artist, album, or Brazilian genre.', 'Tente buscar por outro artista, álbum ou gênero brasileiro.')} />}
    </ScrollView>
  )
})

const Progress = memo(({ width }) => {
  const at = useClock((c) => clamp(c.time / c.duration, 0, 1))
  const x = useSpring((at - 1) * width, { stiffness: 150, damping: 24 })
  return <View style={{ height: 2, backgroundColor: fade('#ffffff', 0.18), overflow: 'hidden' }}><Animated.View style={{ width, height: 2, backgroundColor: '#fff', transform: [{ translateX: x }] }} /></View>
})
const Mini = memo(({ track, playing, liked, dispatch }) => {
  const { width } = useWindowDimensions(), edge = useSafeAreaInsets()
  const x = useRef(new Animated.Value(0)).current
  const drag = useDrag((phase, dx, speed) => {
    if (phase === 'lift' && Math.abs(dx + speed * 0.14) > 92) { x.setValue(0); dispatch({ type: 'dismiss' }) }
    else if (phase === 'lift' || phase === 'cancel') Animated.spring(x, { toValue: 0, mass: 1, ...SNAPPY, useNativeDriver: true }).start()
    else x.setValue(dx)
  })
  return (
    <Animated.View {...drag} style={{ position: 'absolute', left: 10, right: 10, bottom: edge.bottom + 66, height: 58, transform: [{ translateX: x }], opacity: x.interpolate({ inputRange: [-190, 0, 190], outputRange: [0.2, 1, 0.2] }) }}>
    <Tap scale={0.985} onPress={() => dispatch({ type: 'open', open: true })} style={{ height: 58, borderRadius: 10, overflow: 'hidden', backgroundColor: mix(mix(track.accent, DEEP, 0.35), PAPER, 0.72), boxShadow: `0px 8px 18px ${fade(PAPER, 0.82)}` }}>
      <View style={{ flex: 1, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 40, height: 40, borderRadius: 6, overflow: 'hidden', backgroundColor: CARD }}>{!!track.cover && <Image source={{ uri: track.cover }} style={{ width: 40, height: 40 }} />}</View>
        <View style={{ flex: 1, gap: 1 }}><Label size={13.5} lines={1} weight="700" color="#fff">{track.title}</Label><Label size={12} lines={1} color={fade('#ffffff', 0.72)}>{track.artist}</Label></View>
        <Tap scale={0.88} onPress={() => dispatch({ type: 'like', id: track.id })} style={{ width: 34, height: 34, ...CENTER }}><I.Heart size={18} color={liked ? BRIGHT : fade('#ffffff', 0.78)} on={liked} /></Tap>
        <Tap scale={0.88} onPress={() => dispatch({ type: 'toggle' })} style={{ width: 36, height: 36, ...CENTER }}>{playing ? <I.Pause size={20} color="#fff" /> : <I.Play size={21} color="#fff" />}</Tap>
      </View>
      <Progress width={width - 20} />
    </Tap>
    </Animated.View>
  )
})
const TABS = [[['Home', 'Início'], I.Home], [['Search', 'Buscar'], I.Glass], [['Library', 'Biblioteca'], I.Library]]
const TabItem = memo(({ i, on, dispatch }) => {
  const tr = useTr()
  const [name, Icon] = TABS[i], pop = useSpring(on ? 1.06 : 1, { stiffness: 420, damping: 32 }), color = on ? '#fff' : fade(SOFT, 0.78)
  return <Tap scale={0.92} onPress={() => dispatch({ type: 'tab', tab: i })} style={{ flex: 1, height: 54, ...CENTER, gap: 4 }}><Animated.View style={{ transform: [{ scale: pop }] }}><Icon size={23} color={color} on={on} /></Animated.View><Label size={11} line={13} weight={on ? '700' : '500'} color={color}>{tr(...name)}</Label></Tap>
})
const Chrome = memo(({ tab, dismissed, dispatch, ...mini }) => {
  const edge = useSafeAreaInsets(), shade = (height) => ({ position: 'absolute', left: 0, right: 0, bottom: 0, height: edge.bottom + height, pointerEvents: 'none', ...gradient(180, fade(PAPER, 0), PAPER) })
  return (
    <>
      <View style={shade(156)} /><View style={shade(84)} />
      {!dismissed && <Mini {...mini} dispatch={dispatch} />}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: edge.bottom, height: 60, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' }}>{TABS.map((_, i) => <TabItem key={i} i={i} on={i === tab} dispatch={dispatch} />)}</View>
    </>
  )
})

const parseLrc = (text) => text.split('\n').map((l) => l.match(/^\[(\d+):([\d.]+)\]\s*(.+)/)).filter(Boolean).map((m) => ({ time: m[1] * 60 + Number(m[2]), text: m[3] }))
const spread = (text, duration) => {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean), step = (duration > 24 ? duration - 16 : 140) / lines.length
  return lines.map((l, i) => ({ time: 8 + i * step, text: l }))
}
function useLyrics(track) {
  const [answer, set] = useState({ id: 0, lines: [] })
  useEffect(() => {
    const stop = new AbortController(), done = (lines) => set({ id: track.id, lines })
    fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(`${track.title} ${track.artist.split(/[&,(]/)[0].trim()}`)}`, { signal: stop.signal })
      .then((r) => r.json()).then((r) => {
        const synced = r.find((x) => x.syncedLyrics), plain = r.find((x) => x.plainLyrics)
        done(synced ? parseLrc(synced.syncedLyrics) : plain ? spread(plain.plainLyrics, track.duration) : [])
      }).catch(() => { if (!stop.signal.aborted) done([]) })
    return () => stop.abort()
  }, [track.id])
  return answer.id === track.id ? answer.lines : null
}

function Root() {
  const [s, send] = useReducer(reduce, start)
  const tall = (useWindowDimensions().height - useSafeAreaInsets().top) * 0.93
  const dispatch = useCallback((m) => {
    if (!m.quiet) BUZZ[m.type]?.()
    if (m.type === 'pin') NativeModules.BloodifyWidget?.requestPin()
    else if (m.type === 'skip' && m.by < 0 && position().time > 3.5) seek(0)
    else send(m)
  }, [])
  const track = s.queue[s.at], liked = s.likes.includes(track.id), lyrics = useLyrics(track), sounds = s.playing && s.audio && !!track.preview
  const live = useRef(s)
  live.current = s
  useEffect(() => { sounds ? play(track.preview, live.current.pitch, live.current.playMode === 2) : pause() }, [track.id, track.preview, sounds])
  useEffect(() => {
    if (!s.playing || sounds) return
    const id = setInterval(() => advance(0.1 * live.current.pitch, track.duration), 100)
    return () => clearInterval(id)
  }, [track.id, s.playing, sounds])
  useEffect(() => setRate(s.pitch), [s.pitch])
  useEffect(() => setLoop(s.playMode === 2), [s.playMode])
  useEffect(() => { dispatch({ type: 'library', text: require('../assets/library.json'), saved: load('saved', []) }) }, [])
  useEffect(() => { NativeModules.BloodifyWidget?.update(track.title, track.artist, track.album, track.cover, s.playing) }, [track.id, track.cover, s.playing])
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    save('likes', s.likes)
    save('saved', live.current.tracks.filter((t) => !t.featured && s.likes.includes(t.id)))
  }, [s.likes])
  useEffect(() => { save('lang', s.pt) }, [s.pt])
  useEffect(() => {
    if (track.preview) return
    const stop = new AbortController(), title = fold(track.title), artist = fold(track.artist)
    fetch(appleUrl(`${track.title} ${track.artist}`), { signal: stop.signal }).then((r) => r.json()).then((r) => {
      const x = r.results.find((y) => y.previewUrl && fold(y.trackName).startsWith(title) && fold(y.artistName).includes(artist))
      if (x) dispatch({ type: 'sound', id: track.id, cover: song(x).cover, preview: x.previewUrl })
    }).catch(() => {})
    return () => stop.abort()
  }, [track.id, track.preview])
  useEffect(() => {
    const act = (name) => {
      if (name.includes('player')) dispatch({ type: 'open', open: true })
      else if (name.includes('toggle')) dispatch({ type: 'toggle' })
      else if (name.includes('next')) dispatch({ type: 'skip', by: 1 })
      else if (name.includes('prev')) dispatch({ type: 'skip', by: -1 })
    }
    setOnFinish(() => { if (live.current.playMode !== 2) dispatch({ type: 'skip', by: 1 }) })
    Linking.getInitialURL().then((url) => url && act(url))
    const subs = [Linking.addEventListener('url', (e) => act(e.url)), DeviceEventEmitter.addListener('BloodifyWidgetAction', act)]
    return () => subs.forEach((x) => x.remove())
  }, [])
  const close = useCallback(() => dispatch({ type: 'open', open: false }), []), closeList = useCallback(() => dispatch({ type: 'list', list: -1 }), [])
  const closeQueue = useCallback(() => dispatch({ type: 'queue', open: false }), []), closeDeck = useCallback(() => dispatch({ type: 'deck', open: false }), [])
  useEffect(() => {
    const top = s.deckOpen ? closeDeck : s.queueOpen && s.from >= 0 ? closeQueue : s.open ? close : s.list >= 0 ? closeList : null
    if (!top) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { top(); return true })
    return () => sub.remove()
  }, [s.deckOpen, s.queueOpen, s.from, s.open, s.list])
  const screen = { headerConfig: { hidden: true }, style: FILL, contentStyle: { backgroundColor: PAPER } }
  const sheet = { ...screen, stackPresentation: 'formSheet', sheetAllowedDetents: [0.93], sheetGrabberVisible: true, sheetCornerRadius: 28 }
  const chrome = <Chrome tab={s.tab} track={track} playing={s.playing} liked={liked} dismissed={s.dismissed} dispatch={dispatch} />
  return (
    <Lang.Provider value={s.pt}>
      <ScreenStack style={{ flex: 1 }}>
        <ScreenStackItem screenId="root" {...screen}>
          <View style={{ flex: 1, backgroundColor: PAPER }}>
            {s.tab === 0 ? <HomePage id={track.id} likes={s.likes} frames={s.frames} audio={s.audio} dispatch={dispatch} /> : s.tab === 1 ? <SearchPage id={track.id} tracks={s.tracks} dispatch={dispatch} /> : <LibraryPage id={track.id} tracks={s.tracks} likes={s.likes} pt={s.pt} hud={s.hud} dispatch={dispatch} />}
            {chrome}
          </View>
        </ScreenStackItem>
        {s.list >= 0 && <ScreenStackItem screenId="playlist" {...screen} onDismissed={closeList}><View style={{ flex: 1, backgroundColor: PAPER }}><PlaylistScreen list={s.list} id={track.id} dispatch={dispatch} />{chrome}</View></ScreenStackItem>}
        {s.open && (
          <ScreenStackItem screenId="player" {...sheet} onDismissed={close}>
            <Player track={track} playing={s.playing} liked={liked} mode={s.mode} frames={s.frames} lyrics={lyrics} height={tall} from={s.from} playMode={s.playMode} audio={s.audio} pitch={s.pitch} eq={s.eq} hud={s.hud} deckOpen={s.deckOpen} dispatch={dispatch} />
          </ScreenStackItem>
        )}
        {s.queueOpen && s.from >= 0 && <ScreenStackItem screenId="queue" {...sheet} onDismissed={closeQueue}><View style={{ height: tall }}><QueueSheet list={s.from} id={track.id} dispatch={dispatch} /></View></ScreenStackItem>}
        {s.deckOpen && <ScreenStackItem screenId="deck" {...sheet} onDismissed={closeDeck}><View style={{ height: tall }}><DeckSheet track={track} pitch={s.pitch} eq={s.eq} audio={s.audio} hud={s.hud} dispatch={dispatch} /></View></ScreenStackItem>}
      </ScreenStack>
    </Lang.Provider>
  )
}
export default function App() {
  const [ready] = useFonts({ Anton: require('../assets/Anton.ttf') })
  return <SafeAreaProvider style={{ backgroundColor: PAPER }}><StatusBar barStyle="light-content" />{ready && <Root />}</SafeAreaProvider>
}
