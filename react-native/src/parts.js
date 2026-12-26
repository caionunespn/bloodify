import { memo } from 'react'
import { Image, ScrollView, View } from 'react-native'
import * as I from './icons'
import { BLOOD, BRIGHT, CARD, DIM, INK, LINE, SOFT, pill } from './theme'
import { Label, Tap, useTr } from './ui'
import TRACKS from './tracks.json'
import { withKey } from './library'

export const FEATURED = TRACKS.map(withKey)
export const FILL = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }
export const CENTER = { alignItems: 'center', justifyContent: 'center' }
export const MONO = { fontFamily: 'monospace', fontVariant: ['tabular-nums'] }
const GENRES = [['All', 'Tudo'], ['MPB', 'MPB'], ['Samba', 'Samba'], ['BR Rap', 'Rap BR'], ['Soul', 'Soul'], ['BR Rock', 'Rock BR'], ['Afro/Indie', 'Afro/Indie']]
export const useGenre = () => { const tr = useTr(); return (i) => tr(...GENRES[i]) }
export const LISTS = [
  { title: ['Golden Classics', 'Clássicos de Ouro'], sub: ['Tim Maia, Elis, Chico, Milton & Cartola', 'Tim Maia, Elis, Chico, Milton e Cartola'], cover: 0, items: [0, 17, 3, 8, 9, 6, 5, 13] },
  { title: ['Clube & Minas', 'Clube & Minas'], sub: ['Milton Nascimento, Lô Borges & Djavan', 'Milton Nascimento, Lô Borges e Djavan'], cover: 3, items: [3, 29, 5, 17, 14, 28, 9, 13] },
  { title: ['Samba & Courtyard', 'Samba & Quintal'], sub: ['Jorge Ben Jor, Cartola, Alcione & Seu Jorge', 'Jorge Ben Jor, Cartola, Alcione e Seu Jorge'], cover: 1, items: [1, 6, 15, 31, 21, 16, 30, 0] },
  { title: ['BR Rap & Poetry', 'Rap & Poesia BR'], sub: ['Racionais, Emicida, BK, Criolo & Baco', 'Racionais, Emicida, BK, Criolo e Baco'], cover: 4, items: [4, 18, 19, 10, 11, 25] },
  { title: ['Soul & Bahia', 'Soul & Bahia'], sub: ['Liniker, BaianaSystem, Novos Baianos & Gilsons', 'Liniker, BaianaSystem, Novos Baianos e Gilsons'], cover: 2, items: [2, 7, 16, 30, 0, 21, 20, 14] },
  { title: ['Rock & Psychedelia', 'Rock & Psicodelia'], sub: ['Legião, Secos & Molhados, Raul & Mutantes', 'Legião, Secos & Molhados, Raul e Mutantes'], cover: 12, items: [12, 22, 23, 24, 26, 27] },
]

export const Row = memo(({ t, number = 0, wide = 32, height = 66, art = 46, line = true, current, onPress, end }) => (
  <Tap dim={0.55} onPress={onPress} style={{ height, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: line ? 1 : 0, borderColor: LINE }}>
    {number > 0 && <Label anton size={17} color={current ? BLOOD : DIM} style={{ width: wide }}>{String(number).padStart(2, '0')}</Label>}
    <View style={{ width: art, height: art, borderRadius: 8, overflow: 'hidden', backgroundColor: CARD, borderWidth: current ? 1.5 : 0, borderColor: BLOOD }}>{t.cover ? <Image source={{ uri: t.cover }} style={{ width: art, height: art }} /> : <I.Disc />}</View>
    <View style={{ flex: 1, gap: 2 }}><Label size={15} lines={1} weight="600" color={current ? BRIGHT : INK}>{t.title}</Label><Label size={12} lines={1} color={SOFT}>{t.artist} · {t.year}</Label></View>
    {end}
  </Tap>
))
export const Mono = memo(({ children, color = DIM, size = 12, style }) => <Label size={size} color={color} style={[MONO, style]}>{children}</Label>)
export const Pill = memo(({ on, onPress, height = 32, wide = 14, scale = 0.95, size = 12, mono, style, children }) => (
  <Tap scale={scale} onPress={onPress} style={[{ height, paddingHorizontal: wide, ...CENTER, ...pill(on) }, style]}><Label size={size} weight="600" color={on ? '#fff' : SOFT} style={mono && MONO}>{children}</Label></Tap>
))
export const Chips = memo(({ on, onPick, height = 34, pad = 0 }) => {
  const name = useGenre()
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ height, flexGrow: 0 }} contentContainerStyle={{ gap: 8, alignItems: 'center', paddingHorizontal: pad }}>
      {GENRES.map((g, i) => <Pill key={g[0]} on={i === on} onPress={() => onPick(i)}>{name(i)}</Pill>)}
    </ScrollView>
  )
})
export const Round = memo(({ on = false, onPress, label, children }) => <Tap scale={0.92} onPress={onPress} accessibilityLabel={label} style={{ width: 36, height: 36, ...CENTER, ...pill(on) }}>{children}</Tap>)
