// The same songs and the same rules as src/library.blood of Bloodify
const GENRES = ['Todos', 'MPB', 'Samba', 'Rap BR', 'Soul', 'Rock BR', 'Afro/Indie']
const ACCENTS = ['#39B39B', '#F2B134', '#E8233F', '#F06A3E', '#E65245', '#26C2D9'], DEEPS = ['#0C3630', '#4A2E07', '#3A0A10', '#521C10', '#45120E', '#0A3542']

export const fold = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
export const withKey = (t) => ({ ...t, key: fold(`${t.title} ${t.artist} ${t.album}`), keyTitle: fold(t.title).length })
export const isSong = (t, name) => t.key.startsWith(name) && (t.key.length === name.length || t.key[name.length] === ' ')

export function readLibrary(text, featured) {
  const out = []
  for (const line of text.split('\n')) {
    const [title, artist, album, year, genre, duration] = line.split('\t')
    if (!duration) continue
    const name = fold(`${title} ${artist}`)
    if (featured.some((t) => isSong(t, name))) continue
    const c = out.length % 6
    out.push(withKey({ id: 1e11 + out.length, title, artist, album, year: +year, genre: GENRES[genre], duration: +duration, bpm: 104, cover: '', preview: '', canvas: '', preview_offset: -1, accent: ACCENTS[c], deep: DEEPS[c] }))
  }
  return out
}

function restIs(key, at, w, from) {
  if (from >= w.length) return true
  for (let i = from; i < w.length; i++) if (key.charCodeAt(at + i - from) !== w.charCodeAt(i)) return false
  return true
}
function oneOff(key, at, w) {
  let n = 0
  while (n < w.length && key.charCodeAt(at + n) === w.charCodeAt(n)) n++
  return restIs(key, at + n + 1, w, n + 1) || restIs(key, at + n, w, n + 1) || restIs(key, at + n + 1, w, n)
    || (n + 1 < w.length && key.charCodeAt(at + n) === w.charCodeAt(n + 1) && key.charCodeAt(at + n + 1) === w.charCodeAt(n) && restIs(key, at + n + 2, w, n + 2))
}
function wordScore(key, title, w) {
  const named = (at) => (at < title ? 1 : 0)
  if (key.startsWith(w)) return 6 + named(0)
  let found = key.indexOf(' ' + w)
  if (found >= 0) return 6 + named(found + 1)
  found = key.indexOf(w)
  if (found >= 0) return 4 + named(found)
  if (w.length < 4) return 0
  const first = w.charCodeAt(0)
  for (let at = 0; at >= 0; ) {
    if (key.charCodeAt(at) === first && oneOff(key, at, w)) return 2 + named(at)
    at = key.indexOf(' ', at)
    if (at >= 0) at++
  }
  return 0
}
// What to ask Apple for when a genre is open, in the order of GENRES
const GENRE_TERMS = ['', 'mpb', 'samba', 'rap nacional', 'soul brasileiro', 'rock nacional', 'nova mpb']
export const searchTerm = (query, genre) => query.trim() || GENRE_TERMS[genre]
export const inGenre = (t, genre) => !genre || t.genre === GENRES[genre]

export function searchCatalog(tracks, query, genre = 0) {
  const words = fold(query).split(' ').filter(Boolean)
  if (!words.length) return genre ? tracks.filter((t) => inGenre(t, genre)) : tracks
  const levels = Array.from({ length: words.length * 7 + 1 }, () => [])
  for (const t of tracks) {
    if (!inGenre(t, genre)) continue
    let total = 0
    for (const w of words) {
      const score = wordScore(t.key, t.keyTitle, w)
      if (!score) { total = 0; break }
      total += score
    }
    if (total) levels[total].push(t)
  }
  return levels.reverse().flat()
}
