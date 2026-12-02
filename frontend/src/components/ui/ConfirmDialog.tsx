import { useEffect, useRef, type ReactNode } from 'react'
import Button from './Button'

interface Props {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

/*
  Modal de confirmación basado en <dialog> nativo: atrapa el foco, se cierra con Esc
  y bloquea la página de fondo. Clic fuera del recuadro también cancela.
*/
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
}: Props) {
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
      aria-labelledby="confirm-dialog-title"
      onCancel={(e) => {
        e.preventDefault() // Esc: dejamos que React controle el cierre
        onCancel()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel() // clic en el fondo oscuro
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[1.75rem] bg-surface p-0 text-text shadow-2xl backdrop:bg-ink/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-6 sm:p-7">
        <h2 id="confirm-dialog-title" className="text-2xl text-text">
          {title}
        </h2>
        <div className="mt-2 text-sm text-text/80">{children}</div>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          {/* El foco empieza en "Cancelar" para evitar confirmaciones accidentales */}
          <Button type="button" variant="outline" onClick={onCancel} autoFocus>
            {cancelLabel}
          </Button>
          <Button type="button" onClick={onConfirm} className="!bg-danger !text-white hover:!bg-danger/90">
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
