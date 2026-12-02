/*
  Convierte una paleta de 6 colores en todas las variables de color que usa el sitio
  (ver src/index.css), para modo claro y oscuro, y la aplica al documento.

  Cuando no hay paleta activa no se inyecta nada y rigen los valores de index.css.
*/

export type ColorRole = 'primary' | 'secondary' | 'accent' | 'highlight' | 'background' | 'text'
export type PaletteColors = Record<ColorRole, string>
export type Mode = 'light' | 'dark'

/** Tinta oscura fija del sitio (texto sobre colores claros). */
export const INK = '#08171c'
const WHITE = '#ffffff'

/* ---------- utilidades de color ---------- */

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function hex([r, g, b]: number[]): string {
  return '#' + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')
}

/** Mezcla `a` con `b`: amount = 0 devuelve `a`, amount = 1 devuelve `b`. */
export function mix(a: string, b: string, amount: number): string {
  const [x, y] = [rgb(a), rgb(b)]
  return hex(x.map((v, i) => v + (y[i] - v) * amount))
}

export function luminance(color: string): number {
  const [r, g, b] = rgb(color).map((c) => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Relación de contraste WCAG 2 (de 1 a 21). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Texto (tinta oscura o blanco) con más contraste sobre `bg`. */
export function onColor(bg: string): string {
  return contrast(bg, INK) >= contrast(bg, WHITE) ? INK : WHITE
}

/** Acerca `color` hacia `toward` hasta lograr `min` de contraste con `bg` (o llegar a `toward`). */
function ensureContrast(color: string, bg: string, min: number, toward: string): string {
  for (let t = 0; t <= 1.0001; t += 0.05) {
    const c = mix(color, toward, t)
    if (contrast(c, bg) >= min) return c
  }
  return toward
}

/* ---------- tema derivado ---------- */

export type ThemeTokens = Record<string, string>

export function buildTheme(p: PaletteColors, mode: Mode): ThemeTokens {
  const dark = mode === 'dark'

  // Fondos y texto
  const background = dark ? mix(p.background, INK, 0.85) : p.background
  const surface = dark ? mix(p.background, INK, 0.92) : mix(p.background, WHITE, 0.95)
  const text = dark ? mix(WHITE, p.background, 0.1) : p.text
  // Hacia dónde "alejarse" del fondo para ganar contraste.
  const away = luminance(surface) > 0.4 ? INK : WHITE

  // Acentos: en oscuro toda la paleta se adapta. Se atenúan mezclándolos con el fondo
  // oscuro (menos brillo) y se aclaran solo si dejan de destacar sobre él (mínimo 3:1).
  const tone = (c: string) => (dark ? ensureContrast(mix(c, background, 0.25), background, 3, WHITE) : c)
  const primary = tone(p.primary)
  const secondary = tone(p.secondary)
  const accent = tone(p.accent)
  const highlight = tone(p.highlight)
  const hoverTarget = luminance(primary) > 0.5 ? INK : WHITE

  return {
    background,
    surface,
    text,
    // Texto secundario: el texto teñido con el fondo, sin bajar de 4.5:1 sobre las tarjetas.
    muted: ensureContrast(mix(text, background, 0.45), surface, 4.5, text),
    border: mix(surface, dark ? text : p.background, dark ? 0.15 : 0.3),

    primary,
    'primary-hover': mix(primary, hoverTarget, 0.18),
    'on-primary': onColor(primary),
    'primary-ink': ensureContrast(primary, surface, 4.5, away),
    'primary-soft': mix(primary, surface, dark ? 0.75 : 0.8),

    secondary,
    'on-secondary': onColor(secondary),
    accent,
    'on-accent': onColor(accent),
    highlight,
    'on-highlight': onColor(highlight),

    inverse: text,
    'on-inverse': onColor(text),
    danger: dark ? '#f04438' : '#b42318',
    'danger-soft': dark ? '#3a1714' : '#fef3f2',
  }
}

/** Los 6 colores de la paleta tal como quedan en el modo indicado. */
export function paletteForMode(p: PaletteColors, mode: Mode): PaletteColors {
  if (mode === 'light') return p
  const t = buildTheme(p, mode)
  return {
    primary: t.primary,
    secondary: t.secondary,
    accent: t.accent,
    highlight: t.highlight,
    background: t.background,
    text: t.text,
  }
}

/* ---------- validación de contraste ---------- */

export interface ContrastCheck {
  /** Colores de la paleta involucrados: [texto, fondo] o solo [fondo] si el texto se calcula solo. */
  roles: ColorRole[]
  /** Aclaración opcional, p. ej. "tarjetas". */
  note?: string
  ratio: number
  min: number
  ok: boolean
  /** Si falla, la paleta no se puede aplicar al sitio. */
  critical: boolean
}

export function checkPalette(p: PaletteColors): ContrastCheck[] {
  const t = buildTheme(p, 'light')
  const checks: Omit<ContrastCheck, 'ok'>[] = [
    { roles: ['text', 'background'], ratio: contrast(t.text, t.background), min: 4.5, critical: true },
    { roles: ['text', 'background'], note: 'tarjetas', ratio: contrast(t.text, t.surface), min: 4.5, critical: true },
    { roles: ['primary'], note: 'texto del botón', ratio: contrast(t['on-primary'], t.primary), min: 4.5, critical: true },
    { roles: ['text', 'highlight'], ratio: contrast(t.text, t.highlight), min: 4.5, critical: false },
  ]
  return checks.map((c) => ({ ...c, ok: c.ratio >= c.min }))
}

/* ---------- aplicar al documento ---------- */

const STYLE_ID = 'palette-theme'
/** Copia del CSS de la paleta activa; index.html la aplica antes de pintar. */
export const PALETTE_CSS_KEY = 'palette-css'

function declarations(tokens: ThemeTokens): string {
  return Object.entries(tokens)
    .map(([k, v]) => `--color-${k}:${v};`)
    .join('')
}

/* `html:root` gana en especificidad a las variables de index.css (`:root`). */
export function themeCss(p: PaletteColors): string {
  return (
    `html:root{${declarations(buildTheme(p, 'light'))}}` +
    `html:root[data-theme='dark']{${declarations(buildTheme(p, 'dark'))}}`
  )
}

/** Aplica la paleta al sitio, o vuelve a la original con `null`. */
export function applyPalette(p: PaletteColors | null) {
  let style = document.getElementById(STYLE_ID)
  if (!p) {
    style?.remove()
    try {
      localStorage.removeItem(PALETTE_CSS_KEY)
    } catch {
      /* sin almacenamiento */
    }
    return
  }
  const css = themeCss(p)
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    document.head.appendChild(style)
  }
  style.textContent = css
  try {
    localStorage.setItem(PALETTE_CSS_KEY, css)
  } catch {
    /* sin almacenamiento: se aplica igual en esta visita */
  }
}
