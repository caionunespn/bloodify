import { memo } from 'react'
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg'
import { BLOOD, BRIGHT, DEEP, INK, PAPER, VINYL, fade } from './theme'

const line = (c, w) => ({ fill: 'none', stroke: c, strokeWidth: w, strokeLinecap: 'round', strokeLinejoin: 'round' })
const icon = (draw) => memo(({ size, color, on }) => <Svg width={size} height={size} viewBox="0 0 24 24">{draw(color, on)}</Svg>)

export const Logo = memo(({ size }) => (
  <Svg width={size} height={size} viewBox="0 0 36 36">
    <Path d="M18 2.2C22.4 9.6 30.2 14.8 30.2 22.4A12.2 12.2 0 0 1 5.8 22.4C5.8 14.8 13.6 9.6 18 2.2Z" fill={BLOOD} />
    <Circle cx={18} cy={22.4} r={8.2} fill={fade(PAPER, 0.86)} stroke={fade(INK, 0.22)} strokeWidth={0.9} />
    <Path d="M13.2 20.6Q18 18.5 22.8 20.6" {...line(INK, 1.55)} />
    <Path d="M14.2 23.4Q18 21.7 21.8 23.4" {...line(BRIGHT, 1.45)} />
    <Path d="M15.4 26.0Q18 24.8 20.6 26.0" {...line(fade(INK, 0.75), 1.3)} />
  </Svg>
))
export const Play = icon((c) => <Path d="M7 4.8L19.8 12L7 19.2Z" fill={c} />)
export const Pause = icon((c) => <><Rect x={6} y={4.5} width={4.2} height={15} rx={1.5} fill={c} /><Rect x={13.8} y={4.5} width={4.2} height={15} rx={1.5} fill={c} /></>)
export const Prev = icon((c) => <><Rect x={5} y={5.5} width={2.4} height={13} rx={1.2} fill={c} /><Path d="M18.5 5.5L9.5 12L18.5 18.5Z" fill={c} /></>)
export const Next = icon((c) => <><Path d="M5.5 5.5L14.5 12L5.5 18.5Z" fill={c} /><Rect x={16.6} y={5.5} width={2.4} height={13} rx={1.2} fill={c} /></>)
export const Heart = icon((c, on) => <Path d="M12 19.0s-7.4-4.7-7.4-10.2A4.3 4.3 0 0 1 12 5.9a4.3 4.3 0 0 1 7.4 2.9c0 5.5-7.4 10.2-7.4 10.2z" {...line(c, on ? 1.8 : 2)} fill={on ? c : 'none'} />)
export const Shuffle = icon((c) => ['M3 7h4.2c1.4 0 2.6.7 3.4 1.9l2.8 4.2c.8 1.2 2 1.9 3.4 1.9H21', 'M3 17h4.2c1.4 0 2.6-.7 3.4-1.9l.8-1.2', 'M14.2 8.8l.4-.6c.8-1.2 2-1.9 3.4-1.9H21', 'M18.5 4.2L21 6.7l-2.5 2.5', 'M18.5 14.5L21 17l-2.5 2.5'].map((d) => <Path key={d} d={d} {...line(c, 2)} />))
export const Sliders = icon((c) => <>{[7, 12, 17].map((y) => <Line key={y} x1={4} y1={y} x2={20} y2={y} {...line(c, 1.9)} />)}<Circle cx={9} cy={7} r={2.3} fill={c} /><Circle cx={15.5} cy={12} r={2.3} fill={c} /><Circle cx={10.5} cy={17} r={2.3} fill={c} /></>)
export const Glass = icon((c, on) => <><Circle cx={10.8} cy={10.8} r={6.8} {...line(c, on ? 2.5 : 1.85)} /><Line x1={15.8} y1={15.8} x2={20.4} y2={20.4} {...line(c, on ? 2.5 : 1.85)} /></>)
export const Library = icon((c, on) => <><Line x1={5} y1={4.8} x2={5} y2={19.2} {...line(c, on ? 2.4 : 1.85)} /><Line x1={10} y1={4.8} x2={10} y2={19.2} {...line(c, on ? 2.4 : 1.85)} /><Path d="M15 5.2l4.4 13.6" {...line(c, on ? 2.4 : 1.85)} /></>)
export const Home = icon((c, on) => on
  ? <Path d="M3.5 10.4L12 3.5l8.5 6.9V19a1.8 1.8 0 0 1-1.8 1.8H14.5v-5.6h-5v5.6H5.3A1.8 1.8 0 0 1 3.5 19v-8.6z" fill={c} />
  : <Path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-4.2v-5.8h-4.6v5.8H5.5A1.5 1.5 0 0 1 4 19v-8.5z" {...line(c, 1.85)} />)
export const Volume = icon((c, on) => <><Path d="M11 5.5L6.5 9.2H3.5v5.6h3L11 18.5V5.5z" {...line(c, 1.9)} />{on ? <><Path d="M15 9.2a4 4 0 0 1 0 5.6" {...line(c, 1.9)} /><Path d="M17.8 6.5a7.5 7.5 0 0 1 0 11" {...line(c, 1.9)} /></> : <><Line x1={15.5} y1={9.5} x2={20} y2={14.5} {...line(c, 1.9)} /><Line x1={20} y1={9.5} x2={15.5} y2={14.5} {...line(c, 1.9)} /></>}</>)
export const RepeatOne = icon((c) => <>{['M17 2.8L20.5 6.3L17 9.8', 'M4 11V9.3A3 3 0 0 1 7 6.3h13.2', 'M7 21.2L3.5 17.7L7 14.2', 'M20 13v1.7a3 3 0 0 1-3 3H3.8'].map((d) => <Path key={d} d={d} {...line(c, 2)} />)}<Path d="M11.6 10.2l1.2-0.8v5.2" {...line(c, 1.8)} /></>)
export const Back = icon((c) => <Path d="M15 6l-6 6 6 6" {...line(c, 2.2)} />)
export const Queue = icon((c) => <><Line x1={4} y1={6.5} x2={20} y2={6.5} {...line(c, 2)} /><Line x1={4} y1={12} x2={16} y2={12} {...line(c, 2)} /><Line x1={4} y1={17.5} x2={13} y2={17.5} {...line(c, 2)} /><Path d="M17.5 14.5L21 16.8L17.5 19.1Z" fill={c} /></>)
export const Down = icon((c) => <Path d="M6 9l6 6 6-6" {...line(c, 2.2)} />)
export const Close = icon((c) => <><Line x1={6.5} y1={6.5} x2={17.5} y2={17.5} {...line(c, 2.1)} /><Line x1={17.5} y1={6.5} x2={6.5} y2={17.5} {...line(c, 2.1)} /></>)

const ring = (r, stroke, w) => <Circle key={r} cx={120} cy={120} r={r} fill="none" stroke={stroke} strokeWidth={w} />
export const Platter = memo(({ size, album }) => (
  <Svg width={size} height={size} viewBox="0 0 240 240" style={{ position: 'absolute' }}>
    <Circle cx={120} cy={120} r={118} fill={VINYL} stroke={fade(INK, 0.22)} strokeWidth={1.5} />
    {ring(108, fade(INK, 0.06), 0.9)}{ring(98, fade(BLOOD, 0.18), 1)}{ring(88, fade(INK, 0.06), 0.9)}{ring(78, fade(album, 0.16), 1)}{ring(68, fade(BLOOD, 0.24), 1.1)}
    <Path d="M44 74 A92 92 0 0 1 116 28" {...line(fade(INK, 0.26), 5)} />
    <Path d="M196 166 A92 92 0 0 1 124 212" {...line(fade(BRIGHT, 0.32), 4.5)} />
    <Circle cx={120} cy={120} r={56} fill={DEEP} stroke={BLOOD} strokeWidth={2.5} />
  </Svg>
))
export const Tonearm = memo(() => (
  <Svg width={68} height={148} viewBox="0 0 72 156">
    <Circle cx={48} cy={22} r={16} fill="#1C1417" stroke={fade(INK, 0.28)} strokeWidth={1.5} />
    <Circle cx={48} cy={22} r={6.5} fill={BLOOD} stroke={fade(INK, 0.55)} strokeWidth={1.2} />
    <Path d="M48 28 L42 108 L26 134" {...line(INK, 4.2)} />
    <Rect x={14} y={126} width={16} height={22} rx={4} fill={BLOOD} stroke={fade(INK, 0.42)} strokeWidth={1.2} />
    <Circle cx={22} cy={144} r={2.6} fill={INK} />
  </Svg>
))
// Stands in for the cover of a song that was not played yet
export const Disc = memo(() => (
  <Svg width={46} height={46} viewBox="0 0 46 46">
    <Circle cx={23} cy={23} r={17} fill={VINYL} stroke={fade(INK, 0.22)} strokeWidth={1} />
    <Circle cx={23} cy={23} r={6} fill={BLOOD} />
  </Svg>
))
