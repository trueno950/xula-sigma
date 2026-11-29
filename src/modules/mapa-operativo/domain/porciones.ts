import type { ClaveDeIcono } from "./iconos";

/** Una porcion del aro del pin: un color de estado y cuantos hechos lo llevan. */
export type PorcionDeEstado = { color: string; conteo: number };

/**
 * S5: el aro del pin dice todos los estados de la calle, no solo el que mas
 * se repite. Antes, dos reportes recibidos y una obra en ejecucion se pintaban
 * como «recibido» y la obra no se veia hasta abrir la ventana. El orden es el
 * de aparicion, que es el de los hechos: estable entre un request y otro.
 */
export function porcionesDeEstado(
  colores: readonly string[],
): PorcionDeEstado[] {
  const conteos = new Map<string, number>();
  for (const color of colores) {
    conteos.set(color, (conteos.get(color) ?? 0) + 1);
  }
  return [...conteos].map(([color, conteo]) => ({ color, conteo }));
}

/**
 * S7: con mas de un tipo, el pin no elige uno. Se compara el icono y no el
 * tipo: un bache reportado y un bache intervenido son el mismo dibujo.
 */
export const tieneVariosTipos = (iconos: readonly ClaveDeIcono[]): boolean =>
  new Set(iconos).size > 1;
