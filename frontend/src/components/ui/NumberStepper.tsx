import { useId, useState, type KeyboardEvent } from 'react'

interface Props {
  label: string
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step?: number
  unit?: string
}

/*
  Campo numérico con botones − / +. Se puede escribir el valor a mano: mientras se
  escribe se acepta cualquier texto y al salir del campo (o con Enter) se ajusta al rango.
*/
export default function NumberStepper({ label, value, onChange, min, max, step = 1, unit }: Props) {
  const id = useId()
  const [draft, setDraft] = useState(String(value))
  // Si el valor cambia desde fuera (botones, restablecer, cargar configuración), se refleja en el campo.
  const [synced, setSynced] = useState(value)
  if (value !== synced) {
    setSynced(value)
    setDraft(String(value))
  }

  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)))

  const commit = (text: string) => {
    const n = Number(text)
    const next = text.trim() === '' || Number.isNaN(n) ? value : clamp(n)
    setDraft(String(next))
    if (next !== value) onChange(next)
  }

  const change = (delta: number) => onChange(clamp(value + delta))

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault() // no enviar el formulario al confirmar el número
      commit(draft)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      change(step)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      change(-step)
    }
  }

  const buttonClass =
    'flex w-11 shrink-0 items-center justify-center text-lg leading-none text-text transition-colors hover:bg-background/20 focus:outline-none focus-visible:bg-background/20 disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-text">
        {label}
      </label>
      <div className="flex h-[42px] overflow-hidden rounded-lg border border-border bg-surface focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
        <button
          type="button"
          onClick={() => change(-step)}
          disabled={value <= min}
          aria-label={`Reducir ${label.toLowerCase()}`}
          className={`${buttonClass} border-r border-border`}
        >
          −
        </button>
        <div className="flex flex-1 items-center justify-center gap-1">
          <input
            id={id}
            type="text"
            inputMode="numeric"
            role="spinbutton"
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={value}
            value={draft}
            onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ''))}
            onBlur={() => commit(draft)}
            onKeyDown={onKeyDown}
            onFocus={(e) => e.target.select()}
            className="w-12 bg-transparent text-center font-mono text-sm text-text focus:outline-none"
          />
          {unit && <span className="text-xs text-muted">{unit}</span>}
        </div>
        <button
          type="button"
          onClick={() => change(step)}
          disabled={value >= max}
          aria-label={`Aumentar ${label.toLowerCase()}`}
          className={`${buttonClass} border-l border-border`}
        >
          +
        </button>
      </div>
    </div>
  )
}
