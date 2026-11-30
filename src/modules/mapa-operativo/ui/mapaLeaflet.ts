import type { Map as LeafletMap, TileLayer } from "leaflet";
import type { CajaDeMapa, MarcadorDeMapa } from "../domain";
import {
  FONDOS_DEL_MAPA,
  type FondoDeMapa,
  ZOOM_MAXIMO,
} from "./fondosDelMapa";
import {
  dibujarPines,
  firmaDeGrupos,
  gruposDe,
  type PinesDelMapa,
  seleccionarPin,
} from "./pinesLeaflet";
import {
  acercarA,
  anotarVista,
  encenderRuedaAlUsar,
  encuadrar,
  limitesDe,
  PADDING,
  ZOOM_MAXIMO_DE_ENTRADA,
} from "./vistaLeaflet";

export { LIMITES_DE_YUCATAN, ZOOM_DE_CALLE } from "./vistaLeaflet";

export const mensajeDeFalloDeTiles = () =>
  "No se pudieron cargar los mapas. Use la lista de abajo.";

type Opciones = {
  leaflet: typeof import("leaflet");
  elemento: HTMLDivElement;
  caja: CajaDeMapa | null;
  onTileError: () => void;
  /** Elegir un pin avisa que fila del panel quedo elegida (S5). */
  onSeleccion: (clave: string) => void;
  /** `false` con `prefers-reduced-motion`: acercar salta en vez de volar. */
  animar?: boolean;
  /** El fondo con el que arranca; `MAPA` si no se dice. */
  fondo?: FondoDeMapa;
};

/**
 * El mapa armado, con lo que la pantalla le puede pedir. La vista se crea una
 * vez por territorio; los pines se redibujan cuantas veces haga falta sin
 * tocarla (S1).
 */
export type ControlDelMapa = {
  readonly mapa: LeafletMap;
  dibujar(marcadores: readonly MarcadorDeMapa[]): void;
  /** `acercar` es «viene del panel» (S2): desde el pin solo abre la ventana. */
  elegir(clave: string | null, opciones: { acercar: boolean }): void;
  verTodo(): void;
  /** Quita el fondo que hay y pone otro; las capas se crean una sola vez. */
  cambiarFondo(fondo: FondoDeMapa): void;
  pines(): PinesDelMapa;
};

function crearFondos(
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

/**
 * La vista queda bloqueada al territorio elegido: `maxBounds` es la caja de
 * sus calles ubicadas -calculada en el servidor-, `maxBoundsViscosity` 1
 * impide arrastrarla afuera y `minZoom` es el zoom con el que esa caja entra
 * completa, asi que no se puede alejar hasta las comisarias vecinas. Sin
 * caja -territorio sin calles ubicadas- vuelve a Yucatan.
 */
function crearVista({ leaflet, elemento, caja }: Opciones): LeafletMap {
  const limites = limitesDe(caja);
  const mapa = leaflet.map(elemento, {
    maxBounds: limites,
    maxBoundsViscosity: 1,
    scrollWheelZoom: false,
  });
  mapa.setMinZoom(
    Math.min(
      mapa.getBoundsZoom(limites, false, leaflet.point(PADDING)),
      ZOOM_MAXIMO_DE_ENTRADA,
    ),
  );
  encuadrar(mapa, limites);
  anotarVista(mapa, elemento, limites);
  encenderRuedaAlUsar(mapa, elemento);
  return mapa;
}

export function prepararMapaOperativo(opciones: Opciones): ControlDelMapa {
  const { leaflet, caja, onTileError, onSeleccion, animar = true } = opciones;
  const mapa = crearVista(opciones);
  const cambiarFondo = crearFondos(leaflet, mapa, onTileError);
  cambiarFondo(opciones.fondo ?? "MAPA");
  const capa = leaflet.layerGroup().addTo(mapa);
  let marcadores: readonly MarcadorDeMapa[] = [];
  let elegida: string | null = null;
  let pines: PinesDelMapa = new Map();

  let firmaDibujada: string | null = null;

  // Redibujar cierra la ventana abierta y Leaflet tarda 200 ms en quitarla:
  // un zoom que no separa ni junta ninguna calle no toca los pines.
  const redibujar = ({ forzar }: { forzar: boolean }) => {
    const grupos = gruposDe({ mapa, marcadores });
    const firma = firmaDeGrupos(grupos);
    if (!forzar && firma === firmaDibujada) return;
    firmaDibujada = firma;
    const datos = { leaflet, mapa, capa, marcadores, onSeleccion };
    pines = dibujarPines(datos, grupos);
    seleccionarPin(pines, elegida);
  };
  mapa.on("zoomend", () => redibujar({ forzar: false }));

  return {
    mapa,
    dibujar(nuevos) {
      marcadores = nuevos;
      redibujar({ forzar: true });
    },
    elegir(clave, { acercar }) {
      elegida = clave;
      const marcador = marcadores.find((m) => m.clave === clave);
      if (acercar && marcador) acercarA(mapa, marcador.punto, animar);
      seleccionarPin(pines, elegida);
    },
    verTodo: () => encuadrar(mapa, limitesDe(caja)),
    cambiarFondo,
    pines: () => pines,
  };
}
