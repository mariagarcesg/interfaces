import { useId, type ReactNode, type SelectHTMLAttributes } from 'react'

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  /** Contenido extra a la derecha del select (p. ej. un botón). */
  addon?: ReactNode
}

export default function Select({ label, addon, className = '', children, ...rest }: Props) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-text">
        {label}
      </label>
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <select
            id={id}
            className={`block w-full cursor-pointer appearance-none rounded-lg border border-border bg-surface py-2.5 pr-9 pl-3 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 ${className}`}
            {...rest}
          >
            {children}
          </select>
          <svg
            className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            aria-hidden
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
          </svg>
        </div>
        {addon}
      </div>
    </div>
  )
}
