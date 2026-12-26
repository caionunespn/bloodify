export const PAPER = '#000000', CARD = '#110C0E', BLOOD = '#E8233F', BRIGHT = '#FF5345', DEEP = '#7A0C1E'
export const INK = '#FBE9EB', SOFT = '#A8979A', DIM = '#6E5E62', LINE = '#33262A', VINYL = '#0C0A0C'

const parts = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
export const fade = (c, a) => `rgba(${parts(c).join(',')},${a})`
export const mix = (a, b, t) => {
  const y = parts(b)
  return '#' + parts(a).map((x, i) => Math.round(x + (y[i] - x) * t).toString(16).padStart(2, '0')).join('')
}
export const gradient = (angle, from, to) => ({ experimental_backgroundImage: `linear-gradient(${angle}deg, ${from}, ${to})` })
export const pill = (on) =>
  on
    ? { borderRadius: 999, borderWidth: 1, borderColor: fade(BRIGHT, 0.55), ...gradient(135, BLOOD, DEEP) }
    : { borderRadius: 999, borderWidth: 1, borderColor: LINE, backgroundColor: fade('#181013', 0.88) }
export const glass = (radius) => ({ borderRadius: radius, borderWidth: 1, borderColor: fade(INK, 0.14), ...gradient(155, fade('#2A1A1F', 0.8), fade('#1A1114', 0.76)) })
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
export const time = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, '0')}`
