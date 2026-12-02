import { useEffect, useState } from 'react'
import { icons } from './iconPaths'
import { Icon } from './icons'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'theme'

// Tema inicial: el que index.html ya aplicó antes de pintar (guardado o preferencia del sistema).
function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

/*
  Switch de modo oscuro. Cambia el atributo data-theme de <html>, que sobrescribe
  las variables de color de index.css, y recuerda la elección en el navegador.
*/
export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(currentTheme)
  const dark = theme === 'dark'

  useEffect(() => {
    const root = document.documentElement
    if (dark) root.dataset.theme = 'dark'
    else delete root.dataset.theme
  }, [dark])

  const toggle = () => {
    const next: Theme = dark ? 'light' : 'dark'
    setTheme(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Sin almacenamiento: el tema se aplica solo durante esta visita.
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Modo oscuro"
      title={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      onClick={toggle}
      className="relative inline-flex h-9 w-16 shrink-0 items-center rounded-full border border-text/20 bg-surface/70 p-1 backdrop-blur transition-colors hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {/* Iconos de fondo: sol a la izquierda, luna a la derecha */}
      <Icon d={icons.sun} className="absolute left-2 h-4 w-4 text-muted" />
      <Icon d={icons.moon} className="absolute right-2 h-4 w-4 text-muted" />
      {/* Perilla deslizante con el icono del tema activo */}
      <span
        className={`relative flex h-7 w-7 items-center justify-center rounded-full bg-primary text-on-primary shadow-sm transition-transform duration-200 ${
          dark ? 'translate-x-7' : 'translate-x-0'
        }`}
      >
        <Icon d={dark ? icons.moon : icons.sun} className="h-4 w-4" />
      </span>
    </button>
  )
}
