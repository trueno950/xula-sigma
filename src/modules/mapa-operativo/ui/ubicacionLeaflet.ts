import type {
  Circle,
  CircleMarker,
  Map as LeafletMap,
  LocationEvent,
} from "leaflet";
import { type Limites, ZOOM_DE_CALLE } from "./vistaLeaflet";

export const MENSAJE_SIN_UBICACION =
  "No se pudo obtener su ubicación. Revise que el navegador tenga permiso.";

export const MENSAJE_FUERA_DEL_TERRITORIO =
  "Su ubicación está fuera del territorio que muestra el mapa.";

type Opciones = {
  leaflet: typeof import("leaflet");
  mapa: LeafletMap;
  limites: Limites;
  onFallo: (mensaje: string) => void;
};

const dentroDe = (
  limites: Limites,
  { lat, lng }: { lat: number; lng: number },
) =>
  lat >= limites[0][0] &&
  lat <= limites[1][0] &&
  lng >= limites[0][1] &&
  lng <= limites[1][1];

/**
 * «Mi ubicacion» (S3 de `herramientas-del-mapa`). La vista esta bloqueada al
 * territorio (`maxBounds`): una ubicacion afuera no se puede mostrar, asi que
 * se avisa en vez de dejar el mapa pegado al borde sin marca a la vista.
 * Devuelve la funcion que pide la ubicacion al navegador.
 */
export function crearUbicacion({
  leaflet,
  mapa,
  limites,
  onFallo,
}: Opciones): () => void {
  let margen: Circle | null = null;
  let marca: CircleMarker | null = null;

  mapa.on("locationfound", (evento: LocationEvent) => {
    if (!dentroDe(limites, evento.latlng)) {
      onFallo(MENSAJE_FUERA_DEL_TERRITORIO);
      return;
    }
    margen?.remove();
    marca?.remove();
    margen = leaflet
      .circle(evento.latlng, {
        radius: evento.accuracy,
        color: "#1e4798",
        weight: 1,
        fillOpacity: 0.12,
        interactive: false,
      })
      .addTo(mapa);
    marca = leaflet
      .circleMarker(evento.latlng, {
        radius: 7,
        color: "#ffffff",
        weight: 2,
        fillColor: "#1e4798",
        fillOpacity: 1,
      })
      .addTo(mapa);
    mapa.setView(evento.latlng, Math.max(mapa.getZoom(), ZOOM_DE_CALLE));
  });
  mapa.on("locationerror", () => onFallo(MENSAJE_SIN_UBICACION));

  return () =>
    mapa.locate({ enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 });
}
