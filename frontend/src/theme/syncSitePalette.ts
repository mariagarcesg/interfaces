import { palettesApi } from '../api/palettes'
import { applyPalette } from './theme'

/*
  Al iniciar la app, pide al backend la paleta que aplicó el profesor y la aplica.
  index.html ya pintó con la copia local; esto la corrige si cambió desde la última visita.
  Si el backend no responde, se mantiene la copia local.
*/
export function syncSitePalette() {
  palettesApi
    .active()
    .then((p) => applyPalette(p?.colors ?? null))
    .catch(() => {})
}
