// Configuraciones de fuentes. Igual que las paletas, por ahora se guardan solo en el
// navegador (localStorage); cuando exista el backend se reemplazarán por llamadas a la API.

export type FontCategory = 'serif' | 'sans' | 'display' | 'mono' | 'legible'

export interface FontOption {
  family: string
  category: FontCategory
  /** Pesos disponibles en Google Fonts (pedir uno inexistente rompe la carga). */
  weights: string
  /** Fuente genérica de respaldo mientras carga. */
  fallback: string
}

export type SizeRole = 'title' | 'subtitle' | 'body'

export interface FontConfig {
  name: string
  family: string
  sizes: Record<SizeRole, number>
  savedAt: string
}

export const SIZE_ROLES: { role: SizeRole; label: string; min: number; max: number }[] = [
  { role: 'title', label: 'Tamaño de título', min: 1, max: 100 },
  { role: 'subtitle', label: 'Tamaño de subtítulo', min: 1, max: 100 },
  { role: 'body', label: 'Tamaño de párrafo', min: 1, max: 100 },
]

export const FONT_CATEGORIES: { category: FontCategory; label: string }[] = [
  { category: 'serif', label: 'Serif' },
  { category: 'sans', label: 'Sans serif' },
  { category: 'display', label: 'Decorativas' },
  { category: 'mono', label: 'Monoespaciadas' },
  { category: 'legible', label: 'Alta legibilidad' },
]

const SERIF = 'Georgia, serif'
const SANS = 'ui-sans-serif, system-ui, sans-serif'
const MONO = 'ui-monospace, Consolas, monospace'

export const FONT_CATALOG: FontOption[] = [
  { family: 'DM Serif Display', category: 'serif', weights: '400', fallback: SERIF },
  { family: 'Playfair Display', category: 'serif', weights: '400;700', fallback: SERIF },
  { family: 'Merriweather', category: 'serif', weights: '400;700', fallback: SERIF },
  { family: 'Lora', category: 'serif', weights: '400;700', fallback: SERIF },
  { family: 'Libre Baskerville', category: 'serif', weights: '400;700', fallback: SERIF },

  { family: 'Inter', category: 'sans', weights: '400;600;700', fallback: SANS },
  { family: 'Roboto', category: 'sans', weights: '400;700', fallback: SANS },
  { family: 'Poppins', category: 'sans', weights: '400;600;700', fallback: SANS },
  { family: 'Montserrat', category: 'sans', weights: '400;700', fallback: SANS },
  { family: 'Nunito', category: 'sans', weights: '400;700', fallback: SANS },
  { family: 'Open Sans', category: 'sans', weights: '400;700', fallback: SANS },
  { family: 'Lato', category: 'sans', weights: '400;700', fallback: SANS },
  { family: 'Work Sans', category: 'sans', weights: '400;700', fallback: SANS },

  { family: 'Bebas Neue', category: 'display', weights: '400', fallback: SANS },
  { family: 'Abril Fatface', category: 'display', weights: '400', fallback: SERIF },
  { family: 'Righteous', category: 'display', weights: '400', fallback: SANS },
  { family: 'Lobster', category: 'display', weights: '400', fallback: 'cursive' },
  { family: 'Pacifico', category: 'display', weights: '400', fallback: 'cursive' },

  { family: 'JetBrains Mono', category: 'mono', weights: '400;700', fallback: MONO },
  { family: 'Fira Code', category: 'mono', weights: '400;700', fallback: MONO },
  { family: 'Source Code Pro', category: 'mono', weights: '400;700', fallback: MONO },
  { family: 'Space Mono', category: 'mono', weights: '400;700', fallback: MONO },

  { family: 'Atkinson Hyperlegible', category: 'legible', weights: '400;700', fallback: SANS },
  { family: 'Lexend', category: 'legible', weights: '400;700', fallback: SANS },
]

// Valores actuales del sitio (src/index.css).
export const DEFAULT_FAMILY = 'Inter'

export const DEFAULT_SIZES: Record<SizeRole, number> = {
  title: 36,
  subtitle: 24,
  body: 16,
}

/** Valor de `font-family` con su respaldo genérico. */
export function fontStack(family: string): string {
  const option = FONT_CATALOG.find((f) => f.family === family)
  return `'${family}', ${option?.fallback ?? SANS}`
}

/**
 * Inserta (una sola vez) la hoja de estilos de Google Fonts de cada familia.
 * Un <link> por familia: si una falla, las demás cargan igual.
 */
export function loadFonts(families: string[]) {
  for (const family of families) {
    const option = FONT_CATALOG.find((f) => f.family === family)
    if (!option) continue
    const id = `gf-${family.replace(/\s+/g, '-').toLowerCase()}`
    if (document.getElementById(id)) continue
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = `https://fonts.googleapis.com/css2?family=${family.replace(/\s+/g, '+')}:wght@${option.weights}&display=swap`
    document.head.appendChild(link)
  }
}

const STORAGE_KEY = 'font-configs'

export function loadFontConfigs(): FontConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as FontConfig[]) : []
    // Descarta configuraciones guardadas con un formato anterior.
    return parsed.filter((c) => typeof c.family === 'string' && c.sizes?.title && c.sizes?.subtitle)
  } catch {
    return []
  }
}

export function storeFontConfigs(configs: FontConfig[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(configs))
    return true
  } catch {
    return false
  }
}

/* ---------- Fuentes subidas por el usuario ----------
   Se guardan en IndexedDB (los archivos de fuente son demasiado grandes para
   localStorage) y se registran en el documento con la API FontFace. */

export const FONT_FILE_ACCEPT = '.ttf,.otf,.woff,.woff2'
const FONT_FILE_RE = /\.(ttf|otf|woff2?)$/i

export interface CustomFont {
  family: string
  fileName: string
}

interface StoredFont extends CustomFont {
  data: ArrayBuffer
}

const DB_NAME = 'custom-fonts'
const DB_STORE = 'fonts'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(DB_STORE, { keyPath: 'family' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function getStored(db: IDBDatabase, family: string): Promise<StoredFont | undefined> {
  return new Promise((resolve, reject) => {
    const req = db.transaction(DB_STORE).objectStore(DB_STORE).get(family)
    req.onsuccess = () => resolve(req.result as StoredFont | undefined)
    req.onerror = () => reject(req.error)
  })
}

/** Ejecuta escrituras en una sola transacción (todo o nada). */
function write(db: IDBDatabase, ops: (store: IDBObjectStore) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite')
    ops(tx.objectStore(DB_STORE))
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

// FontFace registradas, para poder quitarlas al editar o borrar.
const faces = new Map<string, FontFace>()

async function register(family: string, data: ArrayBuffer) {
  const face = new FontFace(family, data)
  try {
    await face.load()
  } catch {
    throw new Error('El navegador no pudo leer el archivo; puede estar dañado o no ser una fuente')
  }
  document.fonts.add(face)
  faces.set(family, face)
}

function unregister(family: string) {
  const face = faces.get(family)
  if (face) document.fonts.delete(face)
  faces.delete(family)
}

function validateFile(file: File) {
  if (!FONT_FILE_RE.test(file.name)) throw new Error('El archivo debe ser una fuente .ttf, .otf, .woff o .woff2')
}

function validateName(family: string, taken: string[]) {
  if (!family) throw new Error('Escribe un nombre para la fuente')
  if (family.length > 60) throw new Error('El nombre es demasiado largo (máximo 60 caracteres)')
  if (taken.some((t) => t.toLowerCase() === family.toLowerCase()))
    throw new Error(`Ya existe una fuente llamada "${family}"`)
}

/** Registra las fuentes subidas anteriormente y las devuelve. */
export async function loadCustomFonts(): Promise<CustomFont[]> {
  try {
    const db = await openDb()
    const fonts = await new Promise<StoredFont[]>((resolve, reject) => {
      const req = db.transaction(DB_STORE).objectStore(DB_STORE).getAll()
      req.onsuccess = () => resolve(req.result as StoredFont[])
      req.onerror = () => reject(req.error)
    })
    const ok = await Promise.allSettled(fonts.map((f) => (faces.has(f.family) ? null : register(f.family, f.data))))
    return fonts
      .filter((_, i) => ok[i].status === 'fulfilled')
      .map(({ family, fileName }) => ({ family, fileName }))
  } catch {
    return []
  }
}

/**
 * Valida y registra un archivo de fuente, y lo guarda en IndexedDB.
 * El nombre de la familia sale del nombre del archivo. Lanza un Error con un mensaje legible.
 */
export async function addCustomFont(file: File, taken: string[]): Promise<{ font: CustomFont; stored: boolean }> {
  validateFile(file)
  const family = file.name.replace(FONT_FILE_RE, '').replace(/[_-]+/g, ' ').trim()
  validateName(family, taken)

  const font: StoredFont = { family, fileName: file.name, data: await file.arrayBuffer() }
  await register(family, font.data)

  const info = { family, fileName: file.name }
  try {
    const db = await openDb()
    await write(db, (store) => store.put(font))
    return { font: info, stored: true }
  } catch {
    return { font: info, stored: false }
  }
}

/**
 * Renombra una fuente subida y, opcionalmente, reemplaza su archivo.
 * `taken` son los nombres ocupados por otras fuentes (sin incluir la que se edita).
 */
export async function updateCustomFont(
  oldFamily: string,
  newFamily: string,
  file: File | null,
  taken: string[],
): Promise<CustomFont> {
  const family = newFamily.trim()
  validateName(family, taken)
  if (file) validateFile(file)

  const db = await openDb().catch(() => {
    throw new Error('No se pudo acceder al almacenamiento del navegador')
  })
  const current = await getStored(db, oldFamily)
  if (!current) throw new Error(`No se encontró la fuente "${oldFamily}"`)

  const data = file ? await file.arrayBuffer() : current.data
  const fileName = file?.name ?? current.fileName

  // Se registra la nueva antes de quitar la anterior: si el archivo falla, no se pierde nada.
  if (family !== oldFamily || file) {
    const previous = faces.get(oldFamily)
    faces.delete(oldFamily)
    try {
      await register(family, data)
    } catch (err) {
      if (previous) faces.set(oldFamily, previous)
      throw err
    }
    if (previous) document.fonts.delete(previous)
  }

  try {
    await write(db, (store) => {
      if (family !== oldFamily) store.delete(oldFamily)
      store.put({ family, fileName, data } satisfies StoredFont)
    })
  } catch {
    throw new Error('El cambio se aplicó, pero no se pudo guardar de forma permanente')
  }
  return { family, fileName }
}

/** Elimina una fuente subida del documento y de IndexedDB. */
export async function deleteCustomFont(family: string): Promise<void> {
  unregister(family)
  const db = await openDb()
  await write(db, (store) => store.delete(family))
}
