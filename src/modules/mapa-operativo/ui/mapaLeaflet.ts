import type { Map as LeafletMap } from "leaflet";
import type { CajaDeMapa, MarcadorDeMapa } from "../domain";
import { cargarCalor, crearCalor, type FabricaDeCalor } from "./calorLeaflet";
import type { FondoDeMapa } from "./fondosDelMapa";
import { crearFondos } from "./fondosLeaflet";
import { crearMedicion, type Medida } from "./medicionLeaflet";
import {
  dibujarPines,
  firmaDeGrupos,
  gruposDe,
  type PinesDelMapa,
  seleccionarPin,
} from "./pinesLeaflet";
import { crearUbicacion } from "./ubicacionLeaflet";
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
  onUbicacionFallida: (mensaje: string) => void;
  onMedida: (medida: Medida | null) => void;
  /** El complemento del calor; los tests lo reemplazan por un doble. */
  cargarCalor?: () => Promise<FabricaDeCalor>;
};

/** Lo que se ve sobre el fondo (S5 de `herramientas-del-mapa`). */
export type CapasDelMapa = { pines: boolean; nombres: boolean; calor: boolean };

export const CAPAS_INICIALES: CapasDelMapa = {
  pines: true,
  nombres: false,
  calor: false,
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
  capas(capas: CapasDelMapa): void;
  ubicar(): void;
  medir(activa: boolean): void;
  pines(): PinesDelMapa;
};

function agregarEscala(leaflet: typeof import("leaflet"), mapa: LeafletMap) {
  leaflet.control
    .scale({ metric: true, imperial: false, position: "bottomright" })
    .addTo(mapa);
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
  agregarEscala(leaflet, mapa);
  const capa = leaflet.layerGroup().addTo(mapa);
  const ubicar = crearUbicacion({
    leaflet,
    mapa,
    limites: limitesDe(caja),
    onFallo: opciones.onUbicacionFallida,
  });
  const medicion = crearMedicion({
    leaflet,
    mapa,
    onMedida: opciones.onMedida,
  });
  const calor = crearCalor({
    mapa,
    cargar: opciones.cargarCalor ?? cargarCalor,
    onFallo: onTileError,
  });
  let capas = CAPAS_INICIALES;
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
    const datos = {
      leaflet,
      mapa,
      capa,
      marcadores,
      onSeleccion,
      nombres: capas.nombres,
    };
    pines = dibujarPines(datos, grupos);
    seleccionarPin(pines, elegida);
  };
  mapa.on("zoomend", () => redibujar({ forzar: false }));

  return {
    mapa,
    dibujar(nuevos) {
      marcadores = nuevos;
      redibujar({ forzar: true });
      if (capas.calor) calor.mostrar(marcadores);
    },
    elegir(clave, { acercar }) {
      elegida = clave;
      const marcador = marcadores.find((m) => m.clave === clave);
      if (acercar && marcador) acercarA(mapa, marcador.punto, animar);
      seleccionarPin(pines, elegida);
    },
    verTodo: () => encuadrar(mapa, limitesDe(caja)),
    cambiarFondo,
    capas(nuevas) {
      const antes = capas;
      capas = nuevas;
      if (nuevas.pines !== antes.pines) {
        if (nuevas.pines) capa.addTo(mapa);
        else capa.remove();
      }
      if (nuevas.nombres !== antes.nombres) redibujar({ forzar: true });
      if (nuevas.calor !== antes.calor)
        calor.mostrar(nuevas.calor ? marcadores : null);
    },
    ubicar,
    medir: (activa) => medicion.activar(activa),
    pines: () => pines,
  };
}
