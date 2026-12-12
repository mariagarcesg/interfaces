import { useEffect, useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client'
import type { Palette } from '../../api/palettes'
import { icons } from '../../components/iconPaths'
import { Icon } from '../../components/icons'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import SuccessDialog from '../../components/ui/SuccessDialog'
import Input from '../../components/ui/Input'
import Spinner from '../../components/ui/Spinner'
import {
  applyPalette,
  buildTheme,
  checkPalette,
  paletteForMode,
  type ContrastCheck,
  type Mode,
  type PaletteColors,
} from '../../theme/theme'
import SectionBadge from '../home/SectionBadge'
import PaletteStrip from './PaletteStrip'
import { VISION_TYPES, simulatePalette, type VisionType } from './colorBlindness'
import { localStore, openStore, serverStore, type StoreMode } from './paletteStore'
import { COLOR_ROLES, DEFAULT_COLORS, type ColorRole } from './palettes'

// El formulario siempre empieza en blanco: sin nombre y con todos los colores en blanco.
const BLANK_COLORS = Object.fromEntries(COLOR_ROLES.map(({ role }) => [role, '#ffffff'])) as PaletteColors

// Paletas guardadas visibles por página.
const SAVED_PER_PAGE = 4

const roleLabel = Object.fromEntries(COLOR_ROLES.map(({ role, label }) => [role, label])) as Record<ColorRole, string>

const errorMessage = (e: unknown, fallback: string) =>
  e instanceof ApiError ? e.message : e instanceof Error && e.message ? e.message : fallback

// Identificador ficticio de la paleta original (no vive en el servidor).
const ORIGINAL_ID = -1

/*
  Paletas de la materia (solo profesor). Se guardan en el backend; la paleta "en uso"
  se aplica a todo el sitio para todos los visitantes, en modo claro y oscuro.
  Si el servidor no responde, se guardan en este navegador (ver paletteStore.ts).
*/
export default function ColorSettingsPage() {
  const [name, setName] = useState('')
  const [colors, setColors] = useState<PaletteColors>(BLANK_COLORS)
  const [saved, setSaved] = useState<Palette[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  // Dónde se guardan: servidor o, si no responde, este navegador.
  const [mode, setMode] = useState<StoreMode>('server')
  const store = mode === 'server' ? serverStore : localStore
  // Paleta mostrada en la vista previa: null = la que se está editando en el formulario.
  const [previewId, setPreviewId] = useState<number | null>(null)
  // Paleta pendiente de confirmar su eliminación (abre el modal).
  const [toDelete, setToDelete] = useState<Palette | null>(null)
  // Paleta recién eliminada: abre el modal de éxito.
  const [deleted, setDeleted] = useState<Palette | null>(null)
  // Página de la lista de paletas guardadas (4 por página).
  const [savedPage, setSavedPage] = useState(0)
  // Modo (claro/oscuro) de la vista previa: paletas y maqueta.
  const [previewMode, setPreviewMode] = useState<Mode>('light')

  useEffect(() => {
    openStore()
      .then(({ mode, palettes }) => {
        setMode(mode)
        setSaved(palettes)
      })
      .finally(() => setLoading(false))
  }, [])

  const active = saved.find((p) => p.isActive)
  // La paleta original se muestra siempre en la lista; está "en uso" cuando no hay otra activa.
  const originalPalette: Palette = {
    id: ORIGINAL_ID,
    name: 'Original',
    colors: DEFAULT_COLORS,
    isActive: !active,
    createdAt: '',
    updatedAt: '',
  }
  // Contraste de los colores del formulario, mostrado en cada input. Con el formulario
  // todo en blanco no se muestra: aparece cuando se empieza a elegir colores.
  const checks = checkPalette(colors)
  const started = COLOR_ROLES.some(({ role }) => colors[role].toLowerCase() !== BLANK_COLORS[role])
  const previewPalette =
    previewId === ORIGINAL_ID
      ? originalPalette
      : previewId !== null
        ? saved.find((p) => p.id === previewId)
        : undefined
  // Si no se ha elegido otra paleta para probar ni se ha tocado el formulario, la vista
  // previa muestra la paleta actual del sitio (o la original si no hay ninguna aplicada).
  const previewColors = previewPalette?.colors ?? (started ? colors : (active?.colors ?? colors))
  const previewTitle =
    previewPalette?.name ?? (started ? name.trim() || 'Paleta sin nombre' : (active?.name ?? 'Original'))
  const previewStatus = previewPalette
    ? previewPalette.id === ORIGINAL_ID
      ? 'original'
      : 'guardada'
    : started
      ? 'en edición'
      : active
        ? 'en uso'
        : 'original'
  const originalSelected = previewId === ORIGINAL_ID
  const toggleOriginal = () => setPreviewId(originalSelected ? null : ORIGINAL_ID)

  // Tipo de daltonismo simulado en la vista previa.
  const [vision, setVision] = useState<VisionType>('normal')
  const visionInfo = VISION_TYPES.find((v) => v.type === vision)!
  // Paleta en el modo elegido y, sobre ella, la simulación de daltonismo.
  const modeColors = paletteForMode(previewColors, previewMode)
  const shownColors = simulatePalette(modeColors, vision)
  // Colores reales que tendría el sitio (incluye los derivados: superficie, texto de botones…).
  const mock = buildTheme(simulatePalette(previewColors, vision), previewMode)
  // Paginación de las paletas guardadas (se ajusta si se borran elementos).
  const totalPages = Math.max(1, Math.ceil(saved.length / SAVED_PER_PAGE))
  const currentPage = Math.min(savedPage, totalPages - 1)
  const pageItems = saved.slice(currentPage * SAVED_PER_PAGE, (currentPage + 1) * SAVED_PER_PAGE)

  const say = (message: string) => {
    setError('')
    setNotice(message)
  }
  const fail = (message: string) => {
    setNotice('')
    setError(message)
  }

  // Al editar el formulario, la vista previa vuelve a mostrar la paleta en edición.
  const setColor = (role: ColorRole, value: string) => {
    setColors((c) => ({ ...c, [role]: value }))
    setPreviewId(null)
  }

  /** Reemplaza (o agrega al principio) una paleta en la lista local. */
  const upsertLocal = (p: Palette) => setSaved((list) => [p, ...list.filter((s) => s.id !== p.id)])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return fail('Escribe un nombre para la paleta')

    setBusy(true)
    try {
      const { palette, created } = await store.save(trimmed, colors)
      upsertLocal(palette)
      // Si se editó la paleta en uso, el sitio se actualiza al momento.
      if (palette.isActive) applyPalette(palette.colors)
      say(
        `Paleta "${palette.name}" ${created ? 'guardada' : 'actualizada'}.` +
          (palette.isActive ? ' Es la paleta en uso, así que el sitio ya muestra los cambios.' : ''),
      )
      // Formulario limpio para crear la siguiente; la vista previa muestra la recién guardada.
      setName('')
      setColors(BLANK_COLORS)
      setPreviewId(palette.id)
      setSavedPage(0) // la recién guardada queda al principio, en la primera página
    } catch (err) {
      fail(errorMessage(err, 'No se pudo guardar la paleta'))
    } finally {
      setBusy(false)
    }
  }

  const handleReset = () => {
    setName('')
    setColors(BLANK_COLORS)
    setPreviewId(null)
    setError('')
    setNotice('')
  }

  const loadPalette = (p: Palette) => {
    setName(p.name)
    setColors(p.colors)
    setPreviewId(null)
    say(`Paleta "${p.name}" cargada para editar.`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const activate = async (p: Palette) => {
    setBusy(true)
    try {
      const updated = await store.activate(p)
      setSaved((list) => list.map((s) => ({ ...s, isActive: s.id === updated.id })))
      applyPalette(updated.colors)
      say(
        mode === 'server'
          ? `Paleta "${updated.name}" aplicada a todo el sitio.`
          : `Paleta "${updated.name}" aplicada en este navegador.`,
      )
    } catch (err) {
      fail(errorMessage(err, 'No se pudo aplicar la paleta'))
    } finally {
      setBusy(false)
    }
  }

  const resetSite = async () => {
    setBusy(true)
    try {
      await store.resetActive()
      setSaved((list) => list.map((s) => ({ ...s, isActive: false })))
      applyPalette(null)
      say('El sitio volvió a la paleta original.')
    } catch (err) {
      fail(errorMessage(err, 'No se pudo restablecer la paleta original'))
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    const p = toDelete
    setToDelete(null)
    if (!p) return
    setBusy(true)
    try {
      await store.remove(p)
      setSaved((list) => list.filter((s) => s.id !== p.id))
      if (previewId === p.id) setPreviewId(null)
      if (p.isActive) applyPalette(null)
      setError('')
      setNotice('')
      setDeleted(p)
    } catch (err) {
      fail(errorMessage(err, 'No se pudo eliminar la paleta'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
      <SectionBadge>Configuración</SectionBadge>
      <h1 className="mt-4 text-4xl text-text sm:text-5xl">Paleta de colores</h1>

      {/* Paleta que usa el sitio ahora mismo */}
      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-surface px-5 py-4 shadow-sm">
        <span className="text-sm text-muted">{mode === 'server' ? 'Paleta del sitio:' : 'Paleta en este navegador:'}</span>
        <span className="font-medium text-text">{active ? active.name : 'Original'}</span>
        {active && (
          <Button type="button" variant="outline" className="ml-auto px-4 py-1.5 text-xs" onClick={resetSite} disabled={busy}>
            Restablecer paleta original
          </Button>
        )}
      </div>

      <div className="mt-6 grid items-stretch gap-6 lg:grid-cols-3">
        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-6 rounded-[2rem] bg-surface p-6 shadow-xl shadow-text/10 sm:p-8">
          {error && <Alert>{error}</Alert>}
          {notice && (
            <p role="status" className="rounded-lg bg-primary-soft px-3 py-2.5 text-sm text-text">
              {notice}
            </p>
          )}

          <Input
            label="Nombre de la paleta"
            placeholder="Ej. Atardecer, Oficial 2026…"
            maxLength={60}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setPreviewId(null)
            }}
          />

          <fieldset className="space-y-3">
            <legend className="mb-3 text-sm font-medium text-text">Colores</legend>
            {COLOR_ROLES.map(({ role, label, hint }) => (
              <label
                key={role}
                className="flex cursor-pointer items-center gap-4 rounded-xl border border-border p-3 transition-colors hover:bg-background/10"
              >
                <input
                  type="color"
                  value={colors[role]}
                  onChange={(e) => setColor(role, e.target.value)}
                  className="h-12 w-14 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent p-1"
                />
                <span className="flex-1">
                  <span className="block text-sm font-medium text-text">{label}</span>
                  <span className="block text-xs text-muted">{hint}</span>
                  {started && <ContrastBadges role={role} checks={checks} />}
                </span>
                <span className="font-mono text-sm text-text">{colors[role].toUpperCase()}</span>
              </label>
            ))}
          </fieldset>

          <div className="flex flex-wrap gap-3">
            <Button type="submit" loading={busy}>
              Guardar paleta
            </Button>
            <Button type="button" variant="outline" onClick={handleReset}>
              Restablecer
            </Button>
          </div>
        </form>

        {/* Vista previa */}
        <section className="flex flex-col rounded-[2rem] bg-surface p-6 shadow-xl shadow-text/10 sm:p-8">
          <h2 className="text-2xl text-text">Vista previa</h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span>
              {previewTitle} · {previewStatus}
            </span>
            {previewPalette && (
              <button
                type="button"
                onClick={() => setPreviewId(null)}
                className="font-medium text-primary-ink underline-offset-2 hover:underline"
              >
                Ver la paleta en edición
              </button>
            )}
          </div>
          {saved.length > 0 && !previewPalette && (
            <p className="mt-1 text-xs text-muted">Haz clic en una paleta guardada para verla aquí.</p>
          )}

          {/* Selector de simulación de daltonismo (como el simulador de Adobe Color) */}
          <div className="mt-5">
            <p id="vision-label" className="mb-2 text-sm font-medium text-text">
              Simular daltonismo
            </p>
            <div role="radiogroup" aria-labelledby="vision-label" className="flex flex-wrap gap-2">
              {VISION_TYPES.map(({ type, label, hint }) => {
                const isActive = vision === type
                return (
                  <button
                    key={type}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    title={hint}
                    onClick={() => setVision(type)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      isActive ? 'border-inverse bg-inverse text-on-inverse' : 'border-border text-text hover:border-text/40'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
            <p className="mt-2 text-xs text-muted">{visionInfo.hint}</p>
          </div>

          {/* Modo claro / oscuro de la paleta (afecta a todas las vistas de abajo) */}
          <div className="mt-5">
            <p id="mode-label" className="mb-2 text-sm font-medium text-text">
              Modo
            </p>
            <div role="radiogroup" aria-labelledby="mode-label" className="flex flex-wrap gap-2">
              {(['light', 'dark'] as const).map((m) => {
                const isActive = previewMode === m
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => setPreviewMode(m)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      isActive ? 'border-inverse bg-inverse text-on-inverse' : 'border-border text-text hover:border-text/40'
                    }`}
                  >
                    <Icon d={m === 'light' ? icons.sun : icons.moon} className="h-3.5 w-3.5" />
                    {m === 'light' ? 'Modo claro' : 'Modo oscuro'}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Paletas juntas: la original y cómo la ve una persona con el tipo de daltonismo elegido */}
          <div className="mt-5 space-y-4">
            <div>
              <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                Visión normal{previewMode === 'dark' ? ' · modo oscuro' : ''}
              </p>
              <PaletteStrip colors={modeColors} size={vision === 'normal' ? 'lg' : 'md'} />
            </div>
            {vision !== 'normal' && (
              <div>
                <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                  Simulación · {visionInfo.label}
                  {previewMode === 'dark' ? ' · modo oscuro' : ''}
                </p>
                <PaletteStrip colors={shownColors} size="md" />
              </div>
            )}
          </div>

          {/* Maqueta con las mismas combinaciones que usa el sitio */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted">
              Así se vería el sitio en {previewMode === 'dark' ? 'modo oscuro' : 'modo claro'}
              {vision !== 'normal' ? ` con ${visionInfo.label.toLowerCase()}` : ''}:
            </p>
          </div>
          <div className="mt-2 flex flex-1 flex-col rounded-2xl p-5" style={{ background: mock.background }}>
            <p className="font-heading text-3xl" style={{ color: mock.text }}>
              Domina el{' '}
              <span
                className="px-1 italic"
                style={
                  previewMode === 'dark'
                    ? { background: mock.highlight, color: mock['on-highlight'], borderRadius: 6 }
                    : { backgroundImage: `linear-gradient(transparent 60%, ${mock.highlight} 60%)` }
                }
              >
                código
              </span>
            </p>
            <div className="mt-4 rounded-xl p-4" style={{ background: mock.surface }}>
              <p className="text-sm font-medium" style={{ color: mock.text }}>
                Unidad 1 · Fundamentos
              </p>
              <p className="mt-1 text-sm leading-relaxed" style={{ color: mock.muted }}>
                Aprende cómo se diseñan, describen e implementan los lenguajes de programación.
              </p>
              <span
                className="mt-3 inline-block rounded-full px-5 py-2 text-sm font-medium"
                style={{ background: mock.primary, color: mock['on-primary'] }}
              >
                Botón
              </span>
            </div>
          </div>

        </section>

        {/* Paletas guardadas */}
        <section className="flex flex-col rounded-[2rem] bg-surface p-6 shadow-xl shadow-text/10 sm:p-8">
          <h2 className="text-2xl text-text">Paletas guardadas</h2>
          {loading ? (
            <div className="mt-6 flex justify-center">
              <Spinner />
            </div>
          ) : (
            <>
              <ul className="-mx-1 mt-4 min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-1 pr-2">
                {/* Paleta original del sitio: siempre disponible; no se edita ni se elimina. */}
                <li
                  onClick={toggleOriginal}
                  className={`cursor-pointer rounded-xl border p-3 transition-colors ${
                    originalSelected ? 'border-text ring-2 ring-text' : 'border-border hover:border-text/40'
                  }`}
                >
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-text">Original</span>
                    <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted">
                      Del sitio
                    </span>
                    {originalPalette.isActive && (
                      <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-medium text-on-primary">
                        En uso
                      </span>
                    )}
                    {originalSelected && (
                      <span className="shrink-0 rounded-full bg-inverse px-2 py-0.5 text-[10px] font-medium text-on-inverse">
                        En vista previa
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-pressed={originalSelected}
                    aria-label="Ver la paleta original en la vista previa"
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleOriginal()
                    }}
                    className="block w-full rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <PaletteStrip colors={DEFAULT_COLORS} size="sm" />
                  </button>
                  {!originalPalette.isActive && (
                    <div className="mt-3 flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                      <Button
                        type="button"
                        className="px-3 py-1.5 text-xs"
                        onClick={resetSite}
                        disabled={busy}
                      >
                        {mode === 'server' ? 'Aplicar al sitio' : 'Aplicar'}
                      </Button>
                    </div>
                  )}
                </li>

                {pageItems.map((p) => {
                const selected = previewId === p.id
                const blocked = checkPalette(p.colors).some((c) => c.critical && !c.ok)
                // Clic en la paleta: se muestra en la vista previa (otro clic la quita).
                const toggle = () => setPreviewId(selected ? null : p.id)
                return (
                  <li
                    key={p.id}
                    onClick={toggle}
                    className={`cursor-pointer rounded-xl border p-3 transition-colors ${
                      selected ? 'border-text ring-2 ring-text' : 'border-border hover:border-text/40'
                    }`}
                  >
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-text">{p.name}</span>
                      {p.isActive && (
                        <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-medium text-on-primary">
                          En uso
                        </span>
                      )}
                      {selected && (
                        <span className="shrink-0 rounded-full bg-inverse px-2 py-0.5 text-[10px] font-medium text-on-inverse">
                          En vista previa
                        </span>
                      )}
                    </div>
                    {/* Botón real para poder elegirla también con el teclado */}
                    <button
                      type="button"
                      aria-pressed={selected}
                      aria-label={`Ver la paleta ${p.name} en la vista previa`}
                      onClick={(e) => {
                        e.stopPropagation()
                        toggle()
                      }}
                      className="block w-full rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <PaletteStrip colors={p.colors} size="sm" />
                    </button>
                    <div className="mt-3 flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                      {!p.isActive && (
                        <Button
                          type="button"
                          className="px-3 py-1.5 text-xs"
                          onClick={() => activate(p)}
                          disabled={busy || blocked}
                          title={blocked ? 'El contraste del texto es insuficiente: revisa la vista previa' : undefined}
                        >
                          {mode === 'server' ? 'Aplicar al sitio' : 'Aplicar'}
                        </Button>
                      )}
                      <Button type="button" variant="outline" className="px-3 py-1.5 text-xs" onClick={() => loadPalette(p)}>
                        Editar
                      </Button>
                      <Button type="button" variant="ghost" className="px-3 py-1.5 text-xs" onClick={() => setToDelete(p)}>
                        Eliminar
                      </Button>
                    </div>
                    {blocked && !p.isActive && (
                      <p className="mt-2 text-xs text-danger">Contraste insuficiente: no se puede aplicar.</p>
                    )}
                  </li>
                )
              })}
            </ul>
              {saved.length === 0 && (
                <p className="mt-3 text-xs text-muted">Aún no has guardado paletas propias.</p>
              )}
            </>
          )}

          {totalPages > 1 && (
            <nav
              aria-label="Paginación de paletas guardadas"
              className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-4"
            >
              <button
                type="button"
                onClick={() => setSavedPage(currentPage - 1)}
                disabled={currentPage === 0}
                aria-label="Página anterior"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-text transition-colors hover:bg-background/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon d={icons.arrowLeft} className="h-4 w-4" />
              </button>
              <ol className="flex flex-wrap items-center justify-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => setSavedPage(i)}
                      aria-current={i === currentPage ? 'page' : undefined}
                      aria-label={`Página ${i + 1}`}
                      className={`h-9 min-w-9 rounded-full px-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        i === currentPage ? 'bg-inverse text-on-inverse' : 'text-text hover:bg-background/20'
                      }`}
                    >
                      {i + 1}
                    </button>
                  </li>
                ))}
              </ol>
              <button
                type="button"
                onClick={() => setSavedPage(currentPage + 1)}
                disabled={currentPage === totalPages - 1}
                aria-label="Página siguiente"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-text transition-colors hover:bg-background/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon d={icons.arrowRight} className="h-4 w-4" />
              </button>
            </nav>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={toDelete !== null}
        title="¿Eliminar paleta?"
        confirmLabel="Eliminar"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        Se eliminará la paleta <strong className="text-text">"{toDelete?.name}"</strong>.
        {toDelete?.isActive && ' Es la paleta en uso: el sitio volverá a la paleta original.'} Esta acción no se puede
        deshacer.
      </ConfirmDialog>

      <SuccessDialog open={deleted !== null} onClose={() => setDeleted(null)}>
        La paleta <strong className="text-text">"{deleted?.name}"</strong> se eliminó correctamente.
        {deleted?.isActive && ' El sitio volvió a la paleta original.'}
      </SuccessDialog>
    </div>
  )
}

/*
  Contraste de un input con los colores con los que se combina (mínimo 4.5:1).
  En rojo, los fallos que impiden aplicar la paleta al sitio.
*/
function ContrastBadges({ role, checks }: { role: ColorRole; checks: ContrastCheck[] }) {
  const mine = checks.filter((c) => c.roles.includes(role))
  if (mine.length === 0) return null
  return (
    <span className="mt-1.5 flex flex-wrap gap-1.5">
      {mine.map((c, i) => {
        // Con qué se compara: el otro color del par o, si no hay, la aclaración (p. ej. "texto del botón").
        const other = c.roles.find((r) => r !== role)
        const name = [other && roleLabel[other], c.note].filter(Boolean).join(' · ')
        const tone = c.ok
          ? 'bg-accent/25 text-text'
          : c.critical
            ? 'bg-danger-soft text-danger'
            : 'bg-highlight/40 text-text'
        return (
          <span
            key={i}
            title={c.ok ? 'Contraste suficiente' : `Contraste insuficiente: mínimo ${c.min}:1`}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${tone}`}
          >
            <span aria-hidden>{c.ok ? '✓' : '!'}</span>
            {name} {c.ratio.toFixed(1)}:1
            <span className="sr-only">{c.ok ? ' (suficiente)' : ` (mínimo ${c.min}:1)`}</span>
          </span>
        )
      })}
    </span>
  )
}
