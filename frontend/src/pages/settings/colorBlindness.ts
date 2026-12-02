// Simulación de daltonismo, con los mismos tres tipos que el simulador de Adobe Color
// (https://color.adobe.com/create/color-accessibility).
// Usa las matrices de Machado, Oliveira y Fernandes (2009) con severidad máxima,
// aplicadas sobre RGB lineal.

import type { ColorRole } from './palettes'

export type VisionType = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia'

export const VISION_TYPES: { type: VisionType; label: string; hint: string }[] = [
  { type: 'normal', label: 'Visión normal', hint: 'Sin simulación' },
  { type: 'protanopia', label: 'Protanopia', hint: 'No percibe el rojo' },
  { type: 'deuteranopia', label: 'Deuteranopia', hint: 'No percibe el verde (la más común)' },
  { type: 'tritanopia', label: 'Tritanopia', hint: 'No percibe el azul' },
]

type Matrix = [number, number, number][]

const MATRICES: Record<Exclude<VisionType, 'normal'>, Matrix> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
}

const toLinear = (c: number) => {
  const s = c / 255
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

const toSrgb = (l: number) => {
  const v = Math.min(1, Math.max(0, l))
  const s = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055
  return Math.round(s * 255)
}

export function simulateColor(hex: string, type: VisionType): string {
  if (type === 'normal') return hex
  const n = parseInt(hex.slice(1), 16)
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(toLinear)
  const out = MATRICES[type].map(([a, b, c]) => toSrgb(a * rgb[0] + b * rgb[1] + c * rgb[2]))
  return '#' + out.map((v) => v.toString(16).padStart(2, '0')).join('')
}

export function simulatePalette(colors: Record<ColorRole, string>, type: VisionType): Record<ColorRole, string> {
  return Object.fromEntries(
    Object.entries(colors).map(([role, hex]) => [role, simulateColor(hex, type)]),
  ) as Record<ColorRole, string>
}
