/*
  Dónde se guardan las paletas.
  - server: en el backend; la paleta aplicada la ven todos los visitantes.
  - local:  en este navegador (localStorage), cuando el servidor no responde.
            La paleta aplicada solo se ve en este navegador.
  Ambos tienen la misma interfaz, así la página no distingue cuál usa.
*/

import { palettesApi, type Palette } from '../../api/palettes'
import type { PaletteColors } from '../../theme/theme'
import { DEFAULT_COLORS } from './palettes'

export type StoreMode = 'server' | 'local'

export interface PaletteStore {
  list(): Promise<Palette[]>
  save(name: string, colors: PaletteColors): Promise<{ palette: Palette; created: boolean }>
  remove(p: Palette): Promise<void>
  activate(p: Palette): Promise<Palette>
  resetActive(): Promise<void>
}

export const serverStore: PaletteStore = {
  list: palettesApi.list,
  save: palettesApi.save,
  remove: (p) => palettesApi.remove(p.id),
  activate: (p) => palettesApi.activate(p.id),
  resetActive: palettesApi.resetActive,
}

/* ---------- navegador ---------- */

// Misma clave que usaban las primeras versiones, así esas paletas no se pierden.
const LOCAL_KEY = 'palettes'

type StoredPalette = Partial<Palette> & { name: string; colors: Partial<PaletteColors>; savedAt?: string }

function readLocal(): Palette[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    const list = raw ? (JSON.parse(raw) as StoredPalette[]) : []
    // Completa lo que falte en paletas antiguas (id, color de texto, fechas).
    return list.map((p, i) => {
      const date = p.updatedAt ?? p.savedAt ?? new Date(0).toISOString()
      return {
        id: p.id ?? i + 1,
        name: p.name,
        colors: { ...DEFAULT_COLORS, ...p.colors },
        isActive: p.isActive ?? false,
        createdAt: p.createdAt ?? date,
        updatedAt: date,
      }
    })
  } catch {
    return []
  }
}

function writeLocal(list: Palette[]) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list))
  } catch {
    throw new Error('El navegador no permitió guardar la paleta (almacenamiento lleno o bloqueado).')
  }
}

export const localStore: PaletteStore = {
  list: async () => readLocal(),

  save: async (name, colors) => {
    const list = readLocal()
    const existing = list.find((p) => p.name.toLowerCase() === name.toLowerCase())
    const now = new Date().toISOString()
    const palette: Palette = existing
      ? { ...existing, name, colors, updatedAt: now }
      : { id: Math.max(0, ...list.map((p) => p.id)) + 1, name, colors, isActive: false, createdAt: now, updatedAt: now }
    writeLocal([palette, ...list.filter((p) => p.id !== palette.id)])
    return { palette, created: !existing }
  },

  remove: async (p) => writeLocal(readLocal().filter((s) => s.id !== p.id)),

  activate: async (p) => {
    const list = readLocal().map((s) => ({ ...s, isActive: s.id === p.id }))
    writeLocal(list)
    return list.find((s) => s.id === p.id) ?? { ...p, isActive: true }
  },

  resetActive: async () => writeLocal(readLocal().map((s) => ({ ...s, isActive: false }))),
}

/** Usa el servidor si responde; si no, el navegador. */
export async function openStore(): Promise<{ mode: StoreMode; store: PaletteStore; palettes: Palette[] }> {
  try {
    return { mode: 'server', store: serverStore, palettes: await serverStore.list() }
  } catch {
    return { mode: 'local', store: localStore, palettes: readLocal() }
  }
}
