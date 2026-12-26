import { File, Paths } from 'expo-file-system'

const file = (name) => new File(Paths.document, `${name}.json`)
export function load(name, otherwise) {
  try {
    const f = file(name)
    return f.exists ? JSON.parse(f.textSync()) : otherwise
  } catch { return otherwise }
}
export const save = (name, value) => { file(name).write(JSON.stringify(value)).catch(() => {}) }
