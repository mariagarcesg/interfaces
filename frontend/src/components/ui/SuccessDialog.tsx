import { useEffect, useRef, type ReactNode } from 'react'
import Button from './Button'

interface Props {
  open: boolean
  title?: string
  children: ReactNode
  buttonLabel?: string
  onClose: () => void
}

/*
  Modal de un solo botón para avisos de éxito (p. ej. "Eliminado con éxito").
  Basado en <dialog> nativo: atrapa el foco, se cierra con Esc y bloquea el fondo.
  Clic fuera del recuadro también lo cierra.
*/
export default function SuccessDialog({ open, title = 'Eliminado con éxito', children, buttonLabel = 'Aceptar', onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby="success-dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[1.75rem] bg-surface p-0 text-text shadow-2xl backdrop:bg-ink/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-6 sm:p-7">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-lg text-primary-ink">
            ✓
          </span>
          <h2 id="success-dialog-title" className="text-2xl text-text">
            {title}
          </h2>
        </div>
        <div className="mt-3 text-sm text-text/80">{children}</div>
        <div className="mt-6 flex justify-end">
          <Button type="button" onClick={onClose} autoFocus>
            {buttonLabel}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
