// Roles de la paleta de colores. Las paletas se guardan en el backend (ver api/palettes.ts);
// el profesor elige cuál usa el sitio y theme/theme.ts deriva el resto de colores.

import type { ColorRole, PaletteColors } from '../../theme/theme'

export type { ColorRole }
// Texto oscuro o claro (el de más contraste) sobre un color.
export { onColor as readableTextOn } from '../../theme/theme'

// El significado de cada rol coincide con cómo lo usa el sitio (src/index.css).
export const COLOR_ROLES: { role: ColorRole; label: string; hint: string }[] = [
  { role: 'primary', label: 'Principal', hint: 'Botones, enlaces y acentos' },
  { role: 'secondary', label: 'Secundario', hint: 'Detalles e insignias' },
  { role: 'accent', label: 'Acento', hint: 'Tarjetas e ilustraciones' },
  { role: 'highlight', label: 'Resaltado', hint: 'Marcadores de texto y avisos' },
  { role: 'background', label: 'Fondo', hint: 'Fondo de la página' },
  { role: 'text', label: 'Texto', hint: 'Títulos y párrafos' },
]

// Paleta original del sitio: mismos valores que @theme en src/index.css (mantenerlos iguales).
export const DEFAULT_COLORS: PaletteColors = {
  primary: '#fca851',
  secondary: '#50d1fd',
  accent: '#51fcc9',
  highlight: '#fccf51',
  background: '#6d99a7',
  text: '#08171c',
}
