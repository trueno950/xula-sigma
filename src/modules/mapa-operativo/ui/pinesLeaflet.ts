import type { LayerGroup, Map as LeafletMap, Marker } from "leaflet";
import type { MarcadorDeMapa } from "../domain";
import { htmlDeLaVentana, htmlDeMarcador } from "./htmlDeMarcador";

export type PinesDelMapa = ReadonlyMap<string, Marker>;

export type DatosDePines = {
  leaflet: typeof import("leaflet");
  mapa: LeafletMap;
  capa: LayerGroup;
  marcadores: readonly MarcadorDeMapa[];
  onSeleccion: (clave: string) => void;
};

/**
 * El pin no es un circulo igual a todos: `divIcon` deja meter el SVG del tipo
 * y el contador del grupo. `className` propio para no arrastrar la caja
 * blanca que Leaflet le pone a un `divIcon` sin clase.
 */
const iconoDe = (
  leaflet: typeof import("leaflet"),
  marcador: MarcadorDeMapa,
): ReturnType<typeof leaflet.divIcon> =>
  leaflet.divIcon({
    className: "mapa-operativo-pin",
    html: htmlDeMarcador(marcador),
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -19],
  });

/**
 * Vacia la capa y la vuelve a llenar. Los pines viven en su propia capa y no
 * en el mapa para que un refresco con datos nuevos cambie solo los pines y
 * no la vista (S1).
 */
export function dibujarPines({
  leaflet,
  capa,
  marcadores,
  onSeleccion,
}: DatosDePines): PinesDelMapa {
  capa.clearLayers();
  const pines = new Map<string, Marker>();
  for (const marcador of marcadores) {
    const pin = leaflet
      .marker([marcador.punto.latitud, marcador.punto.longitud], {
        icon: iconoDe(leaflet, marcador),
        title: marcador.hechos.map((hecho) => hecho.etiqueta).join(", "),
      })
      .bindPopup(htmlDeLaVentana(marcador))
      .on("click", () => onSeleccion(marcador.clave))
      .addTo(capa);
    pines.set(marcador.clave, pin);
  }
  return pines;
}

/**
 * Marca el pin de la calle elegida y abre su ventana; los demas sueltan la
 * marca y cierran la suya (S5). `data-elegida` es lo que el E2E lee.
 */
export function seleccionarPin(
  pines: PinesDelMapa,
  clave: string | null,
): void {
  for (const [claveDelPin, pin] of pines) {
    const elemento = pin.getElement();
    if (!elemento) continue;
    if (claveDelPin === clave) {
      elemento.dataset.elegida = "1";
      pin.openPopup();
    } else {
      delete elemento.dataset.elegida;
      pin.closePopup();
    }
  }
}
