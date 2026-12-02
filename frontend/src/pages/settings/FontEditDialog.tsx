import { useEffect, useRef, useState, type FormEvent } from 'react'
import Alert from '../../components/ui/Alert'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import { FONT_FILE_ACCEPT, fontStack, type CustomFont } from './fonts'

interface Props {
  /** Fuente que se edita; null = diálogo cerrado. */
  font: CustomFont | null
  /** Guarda los cambios; debe lanzar un Error con mensaje legible si falla. */
  onSave: (name: string, file: File | null) => Promise<void>
  onCancel: () => void
}

/* Modal para renombrar una fuente subida y, si se quiere, reemplazar su archivo. */
export default function FontEditDialog({ font, onSave, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // Abrir/cerrar el <dialog> nativo y reiniciar el formulario con la fuente elegida.
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (font && !dialog.open) dialog.showModal()
    if (!font && dialog.open) dialog.close()
  }, [font])

  const [editing, setEditing] = useState<CustomFont | null>(null)
  if (font !== editing) {
    setEditing(font)
    setName(font?.family ?? '')
    setFile(null)
    setError('')
    setSaving(false)
  }

  const cancel = () => {
    if (!saving) onCancel()
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await onSave(name, file)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la fuente')
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="font-edit-title"
      onCancel={(e) => {
        e.preventDefault()
        cancel()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) cancel()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[1.75rem] bg-surface p-0 text-text shadow-2xl backdrop:bg-ink/60 backdrop:backdrop-blur-sm"
    >
      {font && (
        <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-7">
          <h2 id="font-edit-title" className="text-2xl text-text">
            Editar fuente
          </h2>
          {error && <Alert>{error}</Alert>}

          <Input label="Nombre de la fuente" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} autoFocus />

          <div className="space-y-1.5">
            <p className="text-sm font-medium text-text">Archivo</p>
            <div className="flex items-center gap-3 rounded-lg border border-border p-3">
              <span className="min-w-0 flex-1 truncate text-sm text-muted">
                {file ? (
                  <>
                    <span className="font-medium text-text">{file.name}</span> (nuevo)
                  </>
                ) : (
                  font.fileName
                )}
              </span>
              <Button type="button" variant="outline" className="shrink-0 px-3 py-1.5 text-xs" onClick={() => fileRef.current?.click()}>
                Reemplazar
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept={FONT_FILE_ACCEPT}
                className="hidden"
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null)
                  e.target.value = ''
                }}
              />
            </div>
            {file && (
              <button
                type="button"
                onClick={() => setFile(null)}
                className="text-xs font-medium text-primary-ink underline-offset-2 hover:underline"
              >
                Mantener el archivo actual
              </button>
            )}
          </div>

          {/* Si no se reemplaza el archivo, se puede previsualizar con la fuente actual */}
          {!file && (
            <p className="truncate rounded-lg bg-background/15 px-3 py-2.5 text-2xl text-text" style={{ fontFamily: fontStack(font.family) }}>
              Aa Bb Cc 123
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            <Button type="button" variant="outline" onClick={cancel} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              Guardar cambios
            </Button>
          </div>
        </form>
      )}
    </dialog>
  )
}
