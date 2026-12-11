/*
  Aplica la fuente de una configuración guardada a todo el sitio, sobrescribiendo
  --font-heading y --font-body (ver src/index.css), igual que las paletas en theme.ts.

  Se guarda solo en este navegador (localStorage): index.html la aplica antes de pintar
  para evitar destellos y main.tsx la sincroniza al iniciar (registra la fuente si hace falta).
*/

import { FONT_CATALOG, fontStack, loadCustomFonts, loadFonts, type FontConfig } from '../pages/settings/fonts'

const STYLE_ID = 'font-theme'
/** Copia del CSS de la fuente aplicada; index.html la aplica antes de pintar. */
export const FONT_CSS_KEY = 'font-css'
/** Familia aplicada (para saber cuál configuración está "En uso"). */
export const FONT_FAMILY_KEY = 'font-family'
/** Nombre de la configuración aplicada (insignia "En uso"). */
export const FONT_NAME_KEY = 'font-name'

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

function css(family: string): string {
  const stack = fontStack(family)
  return `html:root{--font-heading:${stack};--font-body:${stack};}`
}

/** Aplica la fuente de `config` al sitio, o vuelve a la original con `null`. */
export function applyFont(config: FontConfig | null) {
  let style = document.getElementById(STYLE_ID)
  if (!config) {
    style?.remove()
    try {
      localStorage.removeItem(FONT_CSS_KEY)
      localStorage.removeItem(FONT_FAMILY_KEY)
      localStorage.removeItem(FONT_NAME_KEY)
    } catch {
      /* sin almacenamiento */
    }
    return
  }
  const text = css(config.family)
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
  } catch {
    /* sin almacenamiento: se aplica igual en esta visita */
  }
}

/*
  Al iniciar la app, vuelve a aplicar la fuente guardada. Si es del catálogo carga su
  hoja de Google Fonts; si es una fuente subida, espera a que loadCustomFonts la registre.
*/
export async function syncSiteFont() {
  const family = loadAppliedFont()
  if (!family) return
  if (FONT_CATALOG.some((f) => f.family === family)) {
    loadFonts([family])
  } else {
    await loadCustomFonts()
  }
  const stack = fontStack(family)
  const text = `html:root{--font-heading:${stack};--font-body:${stack};}`
  let style = document.getElementById(STYLE_ID)
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    document.head.appendChild(style)
  }
  style.textContent = text
}
