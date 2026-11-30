import type { LayerGroup, Map as LeafletMap, Marker } from "leaflet";
import { agruparPorCercania, type MarcadorDeMapa } from "../domain";
import {
  htmlDeBurbuja,
  TAMANO_DE_BURBUJA,
  tituloDeBurbuja,
} from "./htmlDeBurbuja";
import { htmlDeLaVentana, htmlDeMarcador } from "./htmlDeMarcador";
import { PADDING, ZOOM_DE_CALLE } from "./vistaLeaflet";

/** Solo los pines sueltos: una calle dentro de una burbuja no tiene pin. */
export type PinesDelMapa = ReadonlyMap<string, Marker>;

export type DatosDePines = {
  leaflet: typeof import("leaflet");
  mapa: LeafletMap;
  capa: LayerGroup;
  marcadores: readonly MarcadorDeMapa[];
  onSeleccion: (clave: string) => void;
  /** S4 de `herramientas-del-mapa`: el nombre de la calle fijo junto al pin. */
  nombres?: boolean;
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

function pinDe(datos: DatosDePines, marcador: MarcadorDeMapa): Marker {
  const pin = datos.leaflet
    .marker([marcador.punto.latitud, marcador.punto.longitud], {
      icon: iconoDe(datos.leaflet, marcador),
      title: marcador.hechos.map((hecho) => hecho.etiqueta).join(", "),
    })
    .bindPopup(htmlDeLaVentana(marcador));
  // Una burbuja no lleva nombre: junta varias calles y cualquiera mentiria.
  if (datos.nombres) {
    pin.bindTooltip(marcador.calleNombre, {
      permanent: true,
      direction: "right",
      offset: [16, 0],
      className: "mapa-operativo-nombre",
    });
  }
  return pin
    .on("click", () => datos.onSeleccion(marcador.clave))
    .addTo(datos.capa);
}

type Limites = [[number, number], [number, number]];

const limitesDeCalles = (marcadores: readonly MarcadorDeMapa[]): Limites => {
  const latitudes = marcadores.map((m) => m.punto.latitud);
  const longitudes = marcadores.map((m) => m.punto.longitud);
  return [
    [Math.min(...latitudes), Math.min(...longitudes)],
    [Math.max(...latitudes), Math.max(...longitudes)],
  ];
};

/**
 * La burbuja se planta en el punto de su primera calle -la de menor orden,
 * que es la que abrio el grupo- y no en un promedio: un promedio puede caer
 * en medio de una manzana donde no hay ninguna calle. Un clic encuadra sus
 * calles, como mucho hasta el zoom de calle, donde ya no se agrupa.
 */
function burbujaDe(
  datos: DatosDePines,
  marcadores: readonly MarcadorDeMapa[],
): void {
  const [primera] = marcadores;
  if (!primera) return;
  const mitad = TAMANO_DE_BURBUJA / 2;
  datos.leaflet
    .marker([primera.punto.latitud, primera.punto.longitud], {
      icon: datos.leaflet.divIcon({
        className: "mapa-operativo-pin",
        html: htmlDeBurbuja(marcadores),
        iconSize: [TAMANO_DE_BURBUJA, TAMANO_DE_BURBUJA],
        iconAnchor: [mitad, mitad],
      }),
      title: tituloDeBurbuja(marcadores),
    })
    .on("click", () =>
      datos.mapa.fitBounds(limitesDeCalles(marcadores), {
        padding: PADDING,
        maxZoom: ZOOM_DE_CALLE,
      }),
    )
    .addTo(datos.capa);
}

/** S9: los grupos al zoom actual; al zoom de calle, cada calle sola. */
export function gruposDe({
  mapa,
  marcadores,
}: Pick<DatosDePines, "mapa" | "marcadores">): MarcadorDeMapa[][] {
  const zoom = mapa.getZoom();
  if (zoom >= ZOOM_DE_CALLE) return marcadores.map((marcador) => [marcador]);
  const porClave = new Map(marcadores.map((m) => [m.clave, m]));
  const enPantalla = marcadores.map((marcador) => {
    const { x, y } = mapa.project(
      [marcador.punto.latitud, marcador.punto.longitud],
      zoom,
    );
    return { clave: marcador.clave, x, y };
  });
  return agruparPorCercania(enPantalla, TAMANO_DE_BURBUJA).map((claves) =>
    claves.flatMap((clave) => porClave.get(clave) ?? []),
  );
}

/**
 * Vacia la capa y la vuelve a llenar. Los pines viven en su propia capa y no
 * en el mapa para que un refresco con datos nuevos cambie solo los pines y
 * no la vista (S1), y se redibujan con cada cambio de zoom porque las
 * burbujas dependen de el (S9).
 */
export function dibujarPines(
  datos: DatosDePines,
  grupos: readonly MarcadorDeMapa[][] = gruposDe(datos),
): PinesDelMapa {
  datos.capa.clearLayers();
  const pines = new Map<string, Marker>();
  for (const grupo of grupos) {
    const [unica] = grupo;
    if (grupo.length === 1 && unica)
      pines.set(unica.clave, pinDe(datos, unica));
    else burbujaDe(datos, grupo);
  }
  return pines;
}

/** Que calles van juntas: dos zooms con la misma huella dibujan lo mismo. */
export const firmaDeGrupos = (grupos: readonly MarcadorDeMapa[][]): string =>
  grupos.map((grupo) => grupo.map((m) => m.clave).join("+")).join("|");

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
