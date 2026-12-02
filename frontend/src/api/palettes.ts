import type { PaletteColors } from '../theme/theme'
import { api } from './client'

export interface Palette {
  id: number
  name: string
  colors: PaletteColors
  isActive: boolean
  createdAt: string
  updatedAt: string
}

type PaletteResponse = { palette: Palette }

export const palettesApi = {
  /** Paleta que usa el sitio (pública); null = la original. */
  active: () => api<{ palette: Palette | null }>('/theme').then((r) => r.palette),

  // Solo profesor
  list: () => api<{ palettes: Palette[] }>('/teacher/palettes').then((r) => r.palettes),
  save: (name: string, colors: PaletteColors) =>
    api<PaletteResponse & { created: boolean }>('/teacher/palettes', {
      method: 'PUT',
      body: JSON.stringify({ name, colors }),
    }),
  remove: (id: number) => api<void>(`/teacher/palettes/${id}`, { method: 'DELETE' }),
  activate: (id: number) =>
    api<PaletteResponse>(`/teacher/palettes/${id}/activate`, { method: 'POST' }).then((r) => r.palette),
  resetActive: () => api<void>('/teacher/theme', { method: 'DELETE' }),
}
