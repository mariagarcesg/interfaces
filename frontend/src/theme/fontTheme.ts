/*
  Aplica la fuente de una configuración guardada a todo el sitio, sobrescribiendo
  --font-heading y --font-body (ver src/index.css) y los tamaños de texto por tipo
  (h1 = título, h2..h6 = subtítulo, el resto = párrafo), igual que las paletas en theme.ts.

  Se guarda solo en este navegador (localStorage): index.html la aplica antes de pintar
  para evitar destellos y main.tsx la sincroniza al iniciar (registra la fuente si hace falta).
*/

import {
  DEFAULT_SIZES,
  FONT_CATALOG,
  fontStack,
  loadCustomFonts,
  loadFonts,
  type FontConfig,
  type SizeRole,
} from '../pages/settings/fonts'

const STYLE_ID = 'font-theme'
/** Copia del CSS de la fuente aplicada; index.html la aplica antes de pintar. */
export const FONT_CSS_KEY = 'font-css'
/** Familia aplicada (para saber cuál configuración está "En uso"). */
export const FONT_FAMILY_KEY = 'font-family'
/** Nombre de la configuración aplicada (insignia "En uso"). */
export const FONT_NAME_KEY = 'font-name'
/** Tamaños aplicados (título, subtítulo y párrafo). */
export const FONT_SIZES_KEY = 'font-sizes'

export function loadAppliedFont(): string | null {
  try {
    return localStorage.getItem(FONT_FAMILY_KEY)
  } catch {
    return null
  }
}

export function loadAppliedName(): string | null {
  try {
    return localStorage.getItem(FONT_NAME_KEY)
  } catch {
    return null
  }
}

export function loadAppliedSizes(): Record<SizeRole, number> {
  try {
    const raw = localStorage.getItem(FONT_SIZES_KEY)
    if (!raw) return DEFAULT_SIZES
    const parsed = JSON.parse(raw) as Partial<Record<SizeRole, number>>
    return {
      title: parsed.title ?? DEFAULT_SIZES.title,
      subtitle: parsed.subtitle ?? DEFAULT_SIZES.subtitle,
      body: parsed.body ?? DEFAULT_SIZES.body,
    }
  } catch {
    return DEFAULT_SIZES
  }
}

/*
  Reglas sin @layer: ganan a las utilidades de Tailwind (text-sm, sm:text-5xl…).
  `html:root *` iguala todo el texto al tamaño de párrafo; luego los encabezados
  lo sobrescriben con mayor especificidad.
*/
function css(config: FontConfig): string {
  const stack = fontStack(config.family)
  const { title, subtitle, body } = config.sizes
  return (
    `html:root{--font-heading:${stack};--font-body:${stack};` +
    `--font-size-title:${title}px;--font-size-subtitle:${subtitle}px;--font-size-body:${body}px;}` +
    `html:root *{font-size:${body}px;}` +
    `html:root h1{font-size:${title}px;}` +
    `html:root h2,html:root h3,html:root h4,html:root h5,html:root h6{font-size:${subtitle}px;}`
  )
}

/** Aplica la fuente y los tamaños de `config` al sitio, o vuelve a lo original con `null`. */
export function applyFont(config: FontConfig | null) {
  let style = document.getElementById(STYLE_ID)
  if (!config) {
    style?.remove()
    try {
      localStorage.removeItem(FONT_CSS_KEY)
      localStorage.removeItem(FONT_FAMILY_KEY)
      localStorage.removeItem(FONT_NAME_KEY)
      localStorage.removeItem(FONT_SIZES_KEY)
    } catch {
      /* sin almacenamiento */
    }
    return
  }
  const text = css(config)
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    document.head.appendChild(style)
  }
  style.textContent = text
  try {
    localStorage.setItem(FONT_CSS_KEY, text)
    localStorage.setItem(FONT_FAMILY_KEY, config.family)
    localStorage.setItem(FONT_NAME_KEY, config.name)
    localStorage.setItem(FONT_SIZES_KEY, JSON.stringify(config.sizes))
  } catch {
    /* sin almacenamiento: se aplica igual en esta visita */
  }
}

/*
  Al iniciar la app, vuelve a aplicar la fuente y sus tamaños guardados. Si es del catálogo
  carga su hoja de Google Fonts; si es una fuente subida, espera a que loadCustomFonts la registre.
*/
export async function syncSiteFont() {
  const family = loadAppliedFont()
  if (!family) return
  if (FONT_CATALOG.some((f) => f.family === family)) {
    loadFonts([family])
  } else {
    await loadCustomFonts()
  }
  const text = css({ name: family, family, sizes: loadAppliedSizes(), savedAt: '' })
  let style = document.getElementById(STYLE_ID)
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    document.head.appendChild(style)
  }
  style.textContent = text
}
