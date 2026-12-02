import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { NavLink, useLocation } from 'react-router'
import { Icon } from './icons'
import { icons } from './iconPaths'

const ITEMS = [
  { to: '/configuracion/colores', label: 'Colores', hint: 'Paletas y daltonismo', glyph: 'swatch' },
  { to: '/configuracion/fuentes', label: 'Fuentes', hint: 'Tipografía de títulos y párrafos', glyph: 'font' },
] as const

/*
  Botón "Configuración" con menú desplegable. Se cierra con Esc, al hacer clic fuera
  o al elegir una opción; las flechas mueven el foco entre las opciones.
*/
export default function SettingsMenu() {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const { pathname } = useLocation()
  const inSettings = pathname.startsWith('/configuracion')

  // Cerrar al hacer clic fuera.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  // Al abrir, el foco va a la opción activa (o a la primera).
  useEffect(() => {
    if (!open) return
    const active = ITEMS.findIndex((i) => pathname === i.to)
    itemRefs.current[Math.max(active, 0)]?.focus()
  }, [open, pathname])

  const onMenuKeyDown = (e: KeyboardEvent) => {
    const items = itemRefs.current.filter(Boolean) as HTMLAnchorElement[]
    const index = items.indexOf(document.activeElement as HTMLAnchorElement)
    if (e.key === 'Escape') {
      e.preventDefault()
      setOpen(false)
      buttonRef.current?.focus()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[(index + 1) % items.length]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(index - 1 + items.length) % items.length]?.focus()
    } else if (e.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="settings-menu"
        aria-label="Configuración"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault()
            setOpen(true)
          }
        }}
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-2.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-4 ${
          inSettings || open
            ? 'border-inverse bg-inverse text-on-inverse'
            : 'border-text/20 bg-surface/70 text-text backdrop-blur hover:bg-surface'
        }`}
      >
        <Icon d={icons.cog} className="h-4 w-4" />
        <span className="hidden sm:inline">Configuración</span>
        <Icon d={icons.chevronDown} className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          id="settings-menu"
          role="menu"
          aria-label="Opciones de configuración"
          onKeyDown={onMenuKeyDown}
          className="absolute right-0 z-40 mt-2 w-64 origin-top-right rounded-2xl border border-border bg-surface p-1.5 shadow-xl shadow-text/15"
        >
          {ITEMS.map((item, i) => (
            <NavLink
              key={item.to}
              ref={(el) => {
                itemRefs.current[i] = el
              }}
              to={item.to}
              role="menuitem"
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors focus:outline-none focus-visible:bg-background/20 ${
                  isActive ? 'bg-primary-soft' : 'hover:bg-background/15'
                }`
              }
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-inverse text-on-inverse">
                {item.glyph === 'swatch' ? (
                  <Icon d={icons.swatch} className="h-4.5 w-4.5" />
                ) : (
                  <span aria-hidden className="font-heading text-base leading-none">
                    Aa
                  </span>
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-text">{item.label}</span>
                <span className="block truncate text-xs font-normal text-muted">{item.hint}</span>
              </span>
            </NavLink>
          ))}
        </div>
      )}
    </div>
  )
}
