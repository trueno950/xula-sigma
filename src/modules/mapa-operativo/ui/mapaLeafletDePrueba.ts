import { vi } from "vitest";
import type { CajaDeMapa, MarcadorDeMapa } from "../domain";
import { cajaDePuntos } from "../domain";
import { HECHO_DE_REPORTE, marcadorDe } from "./mapaDePrueba";
import { type ControlDelMapa, prepararMapaOperativo } from "./mapaLeaflet";

/**
 * El doble de Leaflet que comparten los tests del mapa. Vive en un
 * `*DePrueba.ts` y no en cada suite por la metrica de lineas por archivo
 * (`AGENTS.md`): la vista acotada, la seleccion y la agrupacion necesitan el
 * mismo mapa falso, y copiarlo en cada una era la unica otra salida.
 */
export type ElementoFalso = {
  dataset: Record<string, string>;
  style: Record<string, string>;
};

export type MarcadorFalso = {
  bindPopup: (html: string) => MarcadorFalso;
  addTo: () => MarcadorFalso;
  on: (evento: string, escucha: () => void) => MarcadorFalso;
  getElement: () => ElementoFalso;
  openPopup: () => MarcadorFalso;
  closePopup: () => MarcadorFalso;
  disparar: (evento: string) => void;
};

type Escucha = () => void;

const PIXELES_POR_GRADO = 256 / 360;

export const MARCADOR = marcadorDe([HECHO_DE_REPORTE], {
  clave: "calle-1",
  orden: 1,
});

/**
 * `project` es una proyeccion lineal con la escala de Leaflet en el ecuador
 * -256 px por vuelta completa al zoom 0, el doble por cada nivel-. Alcanza
 * para que la distancia en pantalla entre dos calles dependa del zoom, que es
 * lo que la agrupacion mira.
 */
export const crearMapaFalso = (zoomDeLaCaja = 13) => {
  const escuchas = new Map<string, Escucha[]>();
  let zoom = zoomDeLaCaja;
  const disparar = (evento: string) => {
    for (const escucha of escuchas.get(evento) ?? []) escucha();
  };
  const mapa = {
    fitBounds: vi.fn(),
    setMinZoom: vi.fn(),
    getBoundsZoom: vi.fn(() => zoomDeLaCaja),
    getMinZoom: vi.fn(() => zoomDeLaCaja),
    getZoom: vi.fn(() => zoom),
    setView: vi.fn((_centro: [number, number], nuevo: number) => {
      const cambio = nuevo !== zoom;
      zoom = nuevo;
      if (cambio) disparar("zoomend");
      disparar("moveend");
      return mapa;
    }),
    project: vi.fn((punto: [number, number], z: number) => ({
      x: punto[1] * PIXELES_POR_GRADO * 2 ** z,
      y: -punto[0] * PIXELES_POR_GRADO * 2 ** z,
    })),
    on: vi.fn((eventos: string, escucha: Escucha) => {
      for (const evento of eventos.split(" ")) {
        escuchas.set(evento, [...(escuchas.get(evento) ?? []), escucha]);
      }
      return mapa;
    }),
    scrollWheelZoom: {
      enable: vi.fn(),
      disable: vi.fn(),
    },
    remove: vi.fn(),
    disparar,
  };
  return mapa;
};

export type MapaFalso = ReturnType<typeof crearMapaFalso>;

export const crearMarcadorFalso = (elemento: ElementoFalso): MarcadorFalso => {
  const escuchas: Record<string, () => void> = {};
  const marcador = {} as MarcadorFalso;
  marcador.bindPopup = vi.fn(() => marcador);
  marcador.addTo = vi.fn(() => marcador);
  marcador.on = vi.fn((evento, escucha) => {
    escuchas[evento] = escucha;
    return marcador;
  });
  marcador.getElement = () => elemento;
  marcador.openPopup = vi.fn(() => marcador);
  marcador.closePopup = vi.fn(() => marcador);
  marcador.disparar = (evento) => escuchas[evento]?.();
  return marcador;
};

type Datos = {
  marcadores?: readonly MarcadorDeMapa[];
  caja?: CajaDeMapa | null;
  zoom?: number;
  onSeleccion?: (clave: string) => void;
  onTileError?: () => void;
};

export type CapaDeTilesFalsa = {
  url: string;
  opciones: Record<string, unknown>;
  on: ReturnType<typeof vi.fn>;
  addTo: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
};

export type Montaje = {
  control: ControlDelMapa;
  /** Cada capa de tiles que se pidio, en orden. */
  tiles: readonly CapaDeTilesFalsa[];
  leaflet: typeof import("leaflet");
  mapa: MapaFalso;
  capa: { addTo: () => unknown; clearLayers: ReturnType<typeof vi.fn> };
  elemento: HTMLDivElement;
  /** Cada pin que se creo, de todos los dibujos, en orden. */
  pines: readonly MarcadorFalso[];
  onSeleccion: (clave: string) => void;
};

/** Monta el mapa con marcadores falsos y devuelve lo que cada test mira. */
export const montarMapa = (datos: Datos = {}): Montaje => {
  const mapa = crearMapaFalso(datos.zoom ?? 13);
  const tiles: CapaDeTilesFalsa[] = [];
  const capa = { addTo: vi.fn(() => capa), clearLayers: vi.fn(() => capa) };
  const pines: MarcadorFalso[] = [];
  const onSeleccion = datos.onSeleccion ?? vi.fn();
  const leaflet = {
    map: vi.fn(() => mapa),
    point: vi.fn((punto: [number, number]) => punto),
    tileLayer: vi.fn((url: string, opciones: Record<string, unknown>) => {
      const capaDeTiles: CapaDeTilesFalsa = {
        url,
        opciones,
        on: vi.fn(),
        addTo: vi.fn(() => capaDeTiles),
        remove: vi.fn(() => capaDeTiles),
      };
      tiles.push(capaDeTiles);
      return capaDeTiles;
    }),
    layerGroup: vi.fn(() => capa),
    divIcon: vi.fn((opciones: { html: string }) => opciones),
    marker: vi.fn(() => {
      const marcador = crearMarcadorFalso({ dataset: {}, style: {} });
      pines.push(marcador);
      return marcador;
    }),
  } as unknown as typeof import("leaflet");
  const elemento = { dataset: {} } as unknown as HTMLDivElement;

  const control = prepararMapaOperativo({
    leaflet,
    elemento,
    caja:
      datos.caja === undefined ? cajaDePuntos([MARCADOR.punto]) : datos.caja,
    onTileError: datos.onTileError ?? vi.fn(),
    onSeleccion,
  });
  control.dibujar(datos.marcadores ?? [MARCADOR]);

  return {
    control,
    tiles,
    leaflet,
    mapa,
    capa,
    elemento,
    pines,
    onSeleccion,
  };
};

/** Los elementos del DOM falso de cada pin, en el orden en que se crearon. */
export const elementosDe = (montaje: Montaje): readonly ElementoFalso[] =>
  montaje.pines.map((pin) => pin.getElement());

/** El `html` de cada `divIcon` que se pidio, en orden. */
export const iconosDe = (montaje: Montaje): readonly string[] =>
  vi
    .mocked(montaje.leaflet.divIcon)
    .mock.calls.map(([opciones]) => String(opciones?.html ?? ""));
