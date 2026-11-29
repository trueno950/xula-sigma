import type { Map as LeafletMap } from "leaflet";
import type { CajaDeMapa, PuntoDeMapa } from "../domain";

export type Limites = [[number, number], [number, number]];

/**
 * Caja de Yucatan, copiada de `territorio/domain/punto.ts` -no importada,
 * antipatron 8-: aca solo encuadra el mapa, no valida coordenadas. Es la
 * vista de respaldo cuando el territorio elegido no tiene calles ubicadas, y
 * se exporta porque el test la compara con `maxBounds`.
 */
export const LIMITES_DE_YUCATAN: Limites = [
  [19.4333, -90.4667],
  [21.6667, -87.4833],
];
export const PADDING: [number, number] = [24, 24];
/**
 * Hasta donde acerca la vista inicial. Un territorio con una sola calle
 * ubicada, si no, entra a zoom de edificio y se pierde el contexto.
 */
export const ZOOM_MAXIMO_DE_ENTRADA = 15;
/**
 * El zoom al que elegir una calle acerca el mapa (S2), y desde el que ya no
 * se agrupa nada (S9): a esa escala una cuadra de Motul mide unos 150 px, asi
 * que dos calles distintas ya no se tapan.
 */
export const ZOOM_DE_CALLE = 17;

export const limitesDe = (caja: CajaDeMapa | null): Limites =>
  caja
    ? [
        [caja.sur, caja.oeste],
        [caja.norte, caja.este],
      ]
    : LIMITES_DE_YUCATAN;

export function encuadrar(mapa: LeafletMap, limites: Limites): void {
  mapa.fitBounds(limites, {
    maxZoom: ZOOM_MAXIMO_DE_ENTRADA,
    padding: PADDING,
  });
}

/**
 * Lo que el E2E lee para comprobar la vista, sin exponer el mapa de Leaflet
 * en `window`: los limites bloqueados, el zoom minimo y el actual.
 */
export function anotarVista(
  mapa: LeafletMap,
  elemento: HTMLElement,
  limites: Limites,
): void {
  elemento.dataset.limites = limites.flat().join(",");
  elemento.dataset.minZoom = String(mapa.getMinZoom());
  elemento.dataset.zoom = String(mapa.getZoom());
  mapa.on("zoomend", () => {
    elemento.dataset.zoom = String(mapa.getZoom());
  });
}

/**
 * S4: la rueda del raton se enciende solo despues de un clic en el mapa y se
 * apaga al salir. El mapa ocupa media pantalla del telefono y casi toda la
 * del escritorio: con la rueda siempre encendida, desplazarse por la pagina
 * hacia la lista de abajo terminaba alejando el mapa. `data-rueda` es lo que
 * el E2E lee.
 */
export function encenderRuedaAlUsar(
  mapa: LeafletMap,
  elemento: HTMLElement,
): void {
  elemento.dataset.rueda = "apagada";
  mapa.on("click focus", () => {
    mapa.scrollWheelZoom.enable();
    elemento.dataset.rueda = "encendida";
  });
  mapa.on("mouseout blur", () => {
    mapa.scrollWheelZoom.disable();
    elemento.dataset.rueda = "apagada";
  });
}

/** S2: centra en el punto y acerca al zoom de calle, sin alejar nunca. */
export function acercarA(
  mapa: LeafletMap,
  punto: PuntoDeMapa,
  animar: boolean,
): void {
  mapa.setView(
    [punto.latitud, punto.longitud],
    Math.max(mapa.getZoom(), ZOOM_DE_CALLE),
    { animate: animar },
  );
}
