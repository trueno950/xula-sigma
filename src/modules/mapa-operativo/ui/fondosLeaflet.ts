import type { Map as LeafletMap, TileLayer } from "leaflet";
import {
  FONDOS_DEL_MAPA,
  type FondoDeMapa,
  ZOOM_MAXIMO,
} from "./fondosDelMapa";

/** Devuelve la funcion que cambia el fondo; cada capa se crea una sola vez. */
export function crearFondos(
  leaflet: typeof import("leaflet"),
  mapa: LeafletMap,
  onTileError: () => void,
): (fondo: FondoDeMapa) => void {
  const capas = new Map<FondoDeMapa, TileLayer>();
  let puesto: TileLayer | null = null;
  return (fondo) => {
    let capa = capas.get(fondo);
    if (!capa) {
      const definicion = FONDOS_DEL_MAPA[fondo];
      capa = leaflet.tileLayer(definicion.url, {
        attribution: definicion.atribucion,
        maxNativeZoom: definicion.zoomNativo,
        maxZoom: ZOOM_MAXIMO,
      });
      capa.on("tileerror", onTileError);
      capas.set(fondo, capa);
    }
    if (capa === puesto) return;
    puesto?.remove();
    capa.addTo(mapa);
    puesto = capa;
  };
}
