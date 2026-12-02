import { COLOR_ROLES, readableTextOn, type ColorRole } from './palettes'

// Franja de colores con su código hex, como en las paletas de referencia.
// Las 6 columnas siempre caben en el ancho disponible (los textos se recortan si no hay espacio).
export default function PaletteStrip({
  colors,
  size = 'lg',
}: {
  colors: Record<ColorRole, string>
  size?: 'lg' | 'md' | 'sm'
}) {
  return (
    <div
      className={`grid grid-cols-6 overflow-hidden ${
        size === 'lg' ? 'h-24 rounded-xl' : size === 'md' ? 'h-20 rounded-xl' : 'h-10 rounded-lg'
      }`}
    >
      {COLOR_ROLES.map(({ role, label }) => (
        <div
          key={role}
          className="flex min-w-0 flex-col justify-end px-1.5 py-2 leading-tight"
          style={{ background: colors[role], color: readableTextOn(colors[role]) }}
          title={`${label}: ${colors[role].toUpperCase()}`}
        >
          {size !== 'sm' && (
            <>
              <span className="truncate text-[10px] opacity-80">{label}</span>
              <span className="truncate font-mono text-[10px] font-semibold">{colors[role].toUpperCase()}</span>
            </>
          )}
        </div>
      ))}
    </div>
  )
}
