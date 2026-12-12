import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Icon } from '../../components/icons'
import { icons } from '../../components/iconPaths'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import Input from '../../components/ui/Input'
import NumberStepper from '../../components/ui/NumberStepper'
import Select from '../../components/ui/Select'
import SuccessDialog from '../../components/ui/SuccessDialog'
import FontEditDialog from './FontEditDialog'
import { applyFont, loadAppliedFont, loadAppliedName } from '../../theme/fontTheme'
import {
  DEFAULT_FAMILY,
  DEFAULT_SIZES,
  FONT_CATALOG,
  FONT_CATEGORIES,
  FONT_FILE_ACCEPT,
  SIZE_ROLES,
  addCustomFont,
  deleteCustomFont,
  fontStack,
  loadCustomFonts,
  loadFontConfigs,
  loadFonts,
  storeFontConfigs,
  updateCustomFont,
  type CustomFont,
  type FontConfig,
  type SizeRole,
} from './fonts'

const SAVED_PER_PAGE = 3

// Mismo estilo de texto para los botones "Fuentes guardadas" y "Crear nueva".
const PILL_TEXT = 'text-xs font-semibold uppercase tracking-wide whitespace-nowrap'

export default function FontSettingsPage() {
  const [name, setName] = useState('')
  const [family, setFamily] = useState(DEFAULT_FAMILY)
  const [sizes, setSizes] = useState<Record<SizeRole, number>>(DEFAULT_SIZES)
  const [saved, setSaved] = useState<FontConfig[]>(loadFontConfigs)
  // Fuentes subidas por el usuario (archivos .ttf, .otf, .woff, .woff2).
  const [customFonts, setCustomFonts] = useState<CustomFont[]>([])
  const [fontToEdit, setFontToEdit] = useState<CustomFont | null>(null)
  const [fontToDelete, setFontToDelete] = useState<CustomFont | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  // Configuración mostrada en la vista previa: null = la que se está editando.
  const [previewName, setPreviewName] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<FontConfig | null>(null)
  // Elemento recién eliminado (configuración o fuente): abre el modal de éxito.
  const [deleted, setDeleted] = useState<{ kind: 'config' | 'font'; name: string; restored: boolean } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  // Tarjeta de configuraciones guardadas superpuesta sobre el formulario.
  // Es la vista por defecto: se muestra al entrar y después de guardar.
  const [showSaved, setShowSaved] = useState(true)
  const savedToggleRef = useRef<HTMLButtonElement>(null)
  const savedBackRef = useRef<HTMLButtonElement>(null)
  const [savedPage, setSavedPage] = useState(0)
  // Configuración aplicada a todo el sitio (solo en este navegador).
  const [appliedName, setAppliedName] = useState<string | null>(loadAppliedName)
  const [appliedFamily, setAppliedFamily] = useState<string | null>(loadAppliedFont)

  const applyConfig = async (c: FontConfig) => {
    // Fuente subida: asegura que su FontFace esté registrada antes de aplicarla.
    if (!FONT_CATALOG.some((f) => f.family === c.family)) await loadCustomFonts()
    applyFont(c)
    setAppliedName(c.name)
    setAppliedFamily(c.family)
    showNotice(`Configuración "${c.name}" aplicada a todo el sitio.`)
  }

  const resetApplied = () => {
    applyFont(null)
    setAppliedName(null)
    setAppliedFamily(null)
    showNotice('Se restableció la fuente original del sitio.')
  }

  // Carga las fuentes del catálogo (Google Fonts) y las subidas anteriormente.
  useEffect(() => {
    loadFonts(FONT_CATALOG.map((f) => f.family))
    let cancelled = false
    loadCustomFonts().then((fonts) => {
      if (!cancelled) setCustomFonts(fonts)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Cada aviso nuevo tiene su propio id: reinicia la animación aunque el texto se repita.
  const [noticeId, setNoticeId] = useState(0)
  const showNotice = (text: string) => {
    setNotice(text)
    setNoticeId((n) => n + 1)
  }

  const previewConfig = previewName ? saved.find((c) => c.name === previewName) : undefined
  const previewFamily = previewConfig?.family ?? family
  const previewSizes = previewConfig?.sizes ?? sizes

  const setSize = (role: SizeRole, value: number) => {
    setSizes((s) => ({ ...s, [role]: value }))
    setPreviewName(null)
  }

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // permite volver a elegir el mismo archivo
    if (!file) return
    setUploading(true)
    setError('')
    setNotice('')
    try {
      const taken = [...FONT_CATALOG.map((f) => f.family), ...customFonts.map((f) => f.family)]
      const { font, stored } = await addCustomFont(file, taken)
      const added = font.family
      setCustomFonts((f) => [...f, font])
      setFamily(added)
      setPreviewName(null)
      showNotice(
        stored
          ? `Fuente "${added}" agregada y seleccionada.`
          : `Fuente "${added}" agregada, pero el navegador no permitió guardarla de forma permanente.`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo agregar la fuente')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setNotice('')
    const trimmed = name.trim()
    if (!trimmed) return setError('Escribe un nombre para la configuración')
    setError('')

    // Si ya existe una configuración con ese nombre, se reemplaza.
    const config: FontConfig = { name: trimmed, family, sizes, savedAt: new Date().toISOString() }
    const exists = saved.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())
    const next = [config, ...saved.filter((c) => c.name.toLowerCase() !== trimmed.toLowerCase())]
    setSaved(next)
    const ok = storeFontConfigs(next)
    showNotice(
      ok
        ? `Configuración "${trimmed}" ${exists ? 'actualizada' : 'guardada'}.`
        : `Configuración "${trimmed}" creada, pero el navegador no permitió guardarla de forma permanente.`,
    )

    // Formulario y vista previa vuelven al estado inicial para crear la siguiente.
    setName('')
    setFamily(DEFAULT_FAMILY)
    setSizes(DEFAULT_SIZES)
    setPreviewName(null)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    // Vuelve a la lista de guardadas, en la primera página (donde queda la nueva).
    setShowSaved(true)
    setSavedPage(0)
  }

  const openSaved = () => {
    setShowSaved(true)
    setSavedPage(0)
    // El foco pasa al botón "Volver" en cuanto la tarjeta se monta.
    requestAnimationFrame(() => savedBackRef.current?.focus())
  }

  const closeSaved = () => {
    setShowSaved(false)
    setPreviewName(null) // la vista previa vuelve a mostrar el formulario
    requestAnimationFrame(() => savedToggleRef.current?.focus())
  }

  const loadConfig = (c: FontConfig) => {
    setShowSaved(false)
    setName(c.name)
    setFamily(c.family)
    setSizes(c.sizes)
    setPreviewName(null)
    setError('')
    showNotice(`Configuración "${c.name}" cargada para editar.`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const confirmDelete = () => {
    if (toDelete) {
      const next = saved.filter((c) => c.name !== toDelete.name)
      setSaved(next)
      storeFontConfigs(next)
      if (previewName === toDelete.name) setPreviewName(null)
      setError('')
      setNotice('')
      const wasApplied = toDelete.name === appliedName
      if (wasApplied) {
        applyFont(null)
        setAppliedName(null)
        setAppliedFamily(null)
      }
      setDeleted({ kind: 'config', name: toDelete.name, restored: wasApplied })
    }
    setToDelete(null)
  }

  // Renombrar una fuente subida actualiza también las configuraciones que la usan.
  const saveFontEdit = async (newName: string, file: File | null) => {
    if (!fontToEdit) return
    const old = fontToEdit.family
    const taken = [
      ...FONT_CATALOG.map((f) => f.family),
      ...customFonts.filter((f) => f.family !== old).map((f) => f.family),
    ]
    const updated = await updateCustomFont(old, newName, file, taken)
    setCustomFonts((list) => list.map((f) => (f.family === old ? updated : f)))
    if (updated.family !== old) {
      const next = saved.map((c) => (c.family === old ? { ...c, family: updated.family } : c))
      setSaved(next)
      storeFontConfigs(next)
      setFamily((f) => (f === old ? updated.family : f))
    }
    setFontToEdit(null)
    setError('')
    showNotice(`Fuente "${updated.family}" actualizada.`)
  }

  const confirmFontDelete = async () => {
    const font = fontToDelete
    setFontToDelete(null)
    if (!font) return
    // Se quita de la lista aunque falle el borrado permanente: ya no está registrada.
    setCustomFonts((list) => list.filter((f) => f.family !== font.family))
    if (family === font.family) setFamily(DEFAULT_FAMILY)
    // Si la fuente era la aplicada al sitio, se vuelve a la original.
    const wasApplied = appliedFamily === font.family
    if (wasApplied) {
      applyFont(null)
      setAppliedName(null)
      setAppliedFamily(null)
    }
    try {
      await deleteCustomFont(font.family)
      setError('')
      setNotice('')
      setDeleted({ kind: 'font', name: font.family, restored: wasApplied })
    } catch {
      setError(`La fuente "${font.family}" se quitó, pero no se pudo borrar del navegador.`)
    }
  }

  // Paginación de las configuraciones guardadas (se ajusta si se borran elementos).
  const totalPages = Math.max(1, Math.ceil(saved.length / SAVED_PER_PAGE))
  const currentPage = Math.min(savedPage, totalPages - 1)
  const pageItems = saved.slice(currentPage * SAVED_PER_PAGE, (currentPage + 1) * SAVED_PER_PAGE)

  const usageCount = (family: string) => saved.filter((c) => c.family === family).length

  // Fuente subida seleccionada en el select (para mostrar Editar / Eliminar).
  const selectedCustom = customFonts.find((f) => f.family === family)

  // Una configuración guardada puede usar una fuente subida que ya no está disponible.
  const knownFamilies = new Set([...FONT_CATALOG.map((f) => f.family), ...customFonts.map((f) => f.family)])
  const familyMissing = !knownFamilies.has(family)

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
      {/* Título solo para lectores de pantalla: visualmente las tarjetas empiezan arriba */}
      <h1 className="sr-only">Configuración de fuentes</h1>
      <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        {/* Columna izquierda: formulario y, encima de él, la tarjeta de configuraciones guardadas */}
        <div className="relative min-w-0">
        <form
          onSubmit={handleSubmit}
          inert={showSaved}
          className={`space-y-5 rounded-[2rem] bg-surface p-6 shadow-xl shadow-text/10 sm:p-8 ${showSaved ? 'hidden' : ''}`}
        >
          <h2 className="text-2xl text-text">Configuración</h2>

          {error && <Alert>{error}</Alert>}
          {notice && (
            <p
              key={noticeId}
              role="status"
              onAnimationEnd={() => setNotice('')}
              className="animate-notice rounded-lg bg-primary-soft px-3 py-2.5 text-sm text-text"
            >
              {notice}
            </p>
          )}

          <div className="flex flex-wrap items-stretch gap-2">
            <Button
              ref={savedToggleRef}
              type="button"
              variant="outline"
              className={`!border-highlight !bg-highlight px-4 py-2 !text-text hover:!bg-highlight/80 ${PILL_TEXT}`}
              aria-expanded={showSaved}
              aria-controls="saved-configs"
              onClick={openSaved}
            >
              Fuentes guardadas
              <span className="rounded-full bg-inverse px-1.5 py-0.5 text-[10px] leading-none text-on-inverse">{saved.length}</span>
            </Button>
          </div>

          <Input
            label="Nombre de configuración"
            placeholder="Ej. Clásica, Moderna, Lectura fácil…"
            maxLength={60}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setPreviewName(null)
            }}
          />

          <Select
            label="Tipo de fuente"
            value={family}
            onChange={(e) => {
              setFamily(e.target.value)
              setPreviewName(null)
            }}
            style={{ fontFamily: fontStack(family) }}
            addon={
              <>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  aria-label="Agregar fuente desde un archivo"
                  title="Agregar fuente (.ttf, .otf, .woff, .woff2)"
                  className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg bg-inverse text-xl leading-none text-on-inverse transition-colors hover:bg-inverse/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-wait disabled:opacity-60"
                >
                  {uploading ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  ) : (
                    '+'
                  )}
                </button>
                <input ref={fileRef} type="file" accept={FONT_FILE_ACCEPT} onChange={handleFile} className="hidden" />
              </>
            }
          >
            {familyMissing && <option value={family}>{family} (no disponible)</option>}
            {customFonts.length > 0 && (
              <optgroup label="Mis fuentes">
                {customFonts.map((f) => (
                  <option key={f.family} value={f.family}>
                    {f.family}
                  </option>
                ))}
              </optgroup>
            )}
            {FONT_CATEGORIES.map(({ category, label }) => (
              <optgroup key={category} label={label}>
                {FONT_CATALOG.filter((f) => f.category === category).map((f) => (
                  <option key={f.family} value={f.family}>
                    {f.family}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
          {selectedCustom && (
            <div className="-mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="min-w-0 truncate text-muted">
                Fuente subida: {selectedCustom.fileName}
                {usageCount(selectedCustom.family) > 0 &&
                  ` · en ${usageCount(selectedCustom.family)} configuraci${usageCount(selectedCustom.family) === 1 ? 'ón' : 'ones'}`}
              </span>
              <span className="ml-auto flex gap-3">
                <button
                  type="button"
                  onClick={() => setFontToEdit(selectedCustom)}
                  className="font-medium text-primary-ink underline-offset-2 hover:underline"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setFontToDelete(selectedCustom)}
                  className="font-medium text-danger underline-offset-2 hover:underline"
                >
                  Eliminar
                </button>
              </span>
            </div>
          )}

          {SIZE_ROLES.map(({ role, label, min, max }) => (
            <NumberStepper
              key={role}
              label={label}
              value={sizes[role]}
              min={min}
              max={max}
              unit="px"
              onChange={(v) => setSize(role, v)}
            />
          ))}

          <Button type="submit" className="w-full">
            Guardar
          </Button>
        </form>

        {/* Configuraciones guardadas: cubre el formulario (misma posición y tamaño) */}
        {showSaved && (
        <section
          id="saved-configs"
          aria-label="Fuentes guardadas"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              closeSaved()
            }
          }}
          className="flex animate-fade-in flex-col rounded-[2rem] bg-surface p-6 shadow-xl shadow-text/10 sm:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-2xl text-text">Fuentes guardadas</h2>
              {appliedFamily && (
                <p className="mt-1 text-xs text-muted">
                  En uso en todo el sitio: <span className="font-medium text-text">{appliedName ?? appliedFamily}</span>
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {appliedFamily && (
                <Button type="button" variant="ghost" className={`px-4 py-2 ${PILL_TEXT}`} onClick={resetApplied}>
                  Restablecer fuente original
                </Button>
              )}
              <Button ref={savedBackRef} type="button" variant="outline" className={`px-4 py-2 ${PILL_TEXT}`} onClick={closeSaved}>
                <span aria-hidden className="text-base leading-none">+</span>
                Crear nueva
              </Button>
            </div>
          </div>
          {notice && (
            <p
              key={noticeId}
              role="status"
              onAnimationEnd={() => setNotice('')}
              className="mt-4 animate-notice rounded-lg bg-primary-soft px-3 py-2.5 text-sm text-text"
            >
              {notice}
            </p>
          )}
          {saved.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Todavía no has guardado ninguna configuración de fuentes.</p>
          ) : (
            <ul className="-mx-1 mt-4 max-h-[60vh] space-y-4 overflow-y-auto overscroll-contain p-1 pr-2">
              {pageItems.map((c) => {
                const selected = previewName === c.name
                const toggle = () => setPreviewName(selected ? null : c.name)
                return (
                  <li
                    key={c.name}
                    onClick={toggle}
                    className={`cursor-pointer rounded-xl border p-3 transition-colors ${
                      selected ? 'border-text ring-2 ring-text' : 'border-border hover:border-text/40'
                    }`}
                  >
                    <div className="mb-2 flex flex-col gap-2">
                      <span className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-text">{c.name}</span>
                        {appliedName === c.name && (
                          <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-medium text-on-primary">
                            En uso
                          </span>
                        )}
                        {selected && (
                          <span className="shrink-0 rounded-full bg-inverse px-2 py-0.5 text-[10px] font-medium text-on-inverse">
                            En vista previa
                          </span>
                        )}
                      </span>
                      <div className="flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button
                          type="button"
                          className="px-3 py-1.5 text-xs"
                          onClick={() => applyConfig(c)}
                          disabled={appliedName === c.name}
                        >
                          Aplicar
                        </Button>
                        <Button type="button" variant="outline" className="px-3 py-1.5 text-xs" onClick={() => loadConfig(c)}>
                          Editar
                        </Button>
                        <Button type="button" variant="ghost" className="px-3 py-1.5 text-xs" onClick={() => setToDelete(c)}>
                          Eliminar
                        </Button>
                      </div>
                    </div>
                    {/* Botón real para poder elegirla también con el teclado */}
                    <button
                      type="button"
                      aria-pressed={selected}
                      aria-label={`Ver la configuración ${c.name} en la vista previa`}
                      onClick={(e) => {
                        e.stopPropagation()
                        toggle()
                      }}
                      className="block w-full rounded-lg bg-background/15 px-3 py-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span className="block truncate text-xl text-text" style={{ fontFamily: fontStack(c.family) }}>
                        {c.family}
                      </span>
                      <span className="block font-mono text-xs text-muted">
                        Título {c.sizes.title} · Subtítulo {c.sizes.subtitle} · Párrafo {c.sizes.body} px
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}

          {totalPages > 1 && (
            <nav aria-label="Paginación de fuentes guardadas" className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-4">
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
        )}
        </div>

        {/* Columna derecha: vista previa */}
        <div className="flex min-w-0 flex-col space-y-6">
        <section className="flex min-w-0 flex-1 flex-col rounded-[2rem] bg-surface p-6 shadow-xl shadow-text/10 sm:p-8">
          <h2 className="text-2xl text-text">Vista previa</h2>
          {/* Mini maqueta con la fuente y la paleta actual del sitio */}
          {/* El texto se parte en varias líneas si no cabe, así nunca se sale de la tarjeta */}
          <div
            className="mt-5 flex min-h-56 flex-1 flex-col items-center justify-center overflow-hidden rounded-2xl bg-background p-6 text-center [overflow-wrap:anywhere] sm:p-8"
            style={{ fontFamily: fontStack(previewFamily) }}
          >
            <p className="leading-tight text-primary" style={{ fontSize: previewSizes.title }}>
              Domina el{' '}
              <span className="bg-[linear-gradient(transparent_60%,var(--color-highlight)_60%)] text-text">código</span>
            </p>
            <p className="mt-2 leading-snug text-text" style={{ fontSize: previewSizes.subtitle }}>
              Lenguajes de programación
            </p>
            <p className="mt-3 max-w-3xl leading-relaxed text-text" style={{ fontSize: previewSizes.body }}>
              Aprende cómo se diseñan, describen e implementan los lenguajes de programación.
            </p>
            <span
              className="mt-4 inline-block rounded-full bg-primary px-5 py-2 font-medium text-on-primary"
              style={{ fontSize: previewSizes.body * 0.875 }}
            >
              Botón
            </span>
          </div>
        </section>

        </div>
      </div>

      <FontEditDialog font={fontToEdit} onSave={saveFontEdit} onCancel={() => setFontToEdit(null)} />

      <ConfirmDialog
        open={fontToDelete !== null}
        title="¿Eliminar fuente?"
        confirmLabel="Eliminar"
        onConfirm={confirmFontDelete}
        onCancel={() => setFontToDelete(null)}
      >
        Se eliminará la fuente <strong className="text-text">"{fontToDelete?.family}"</strong>.
        {fontToDelete && usageCount(fontToDelete.family) > 0 && (
          <>
            {' '}
            La usan {usageCount(fontToDelete.family)} configuración(es) guardada(s); se mostrarán como "no disponible"
            hasta que elijas otra fuente.
          </>
        )}{' '}
        Esta acción no se puede deshacer.
      </ConfirmDialog>

      <ConfirmDialog
        open={toDelete !== null}
        title="¿Eliminar configuración?"
        confirmLabel="Eliminar"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        Se eliminará la configuración <strong className="text-text">"{toDelete?.name}"</strong>. Esta acción no se puede
        deshacer.
      </ConfirmDialog>

      <SuccessDialog open={deleted !== null} onClose={() => setDeleted(null)}>
        {deleted?.kind === 'font' ? (
          <>
            La fuente <strong className="text-text">"{deleted.name}"</strong> se eliminó correctamente.
          </>
        ) : (
          <>
            La configuración <strong className="text-text">"{deleted?.name}"</strong> se eliminó correctamente.
          </>
        )}
        {deleted?.restored && ' El sitio volvió a la fuente original.'}
      </SuccessDialog>
    </div>
  )
}
