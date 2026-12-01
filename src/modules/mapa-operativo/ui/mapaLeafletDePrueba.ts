import { vi } from "vitest";
import type { CajaDeMapa, MarcadorDeMapa } from "../domain";
import { cajaDePuntos } from "../domain";
import type { FabricaDeCalor } from "./calorLeaflet";
import {
  crearMapaFalso,
  crearMarcadorFalso,
  type ElementoFalso,
  enMapa,
  type FiguraFalsa,
  fabricaDeFiguras,
  type MapaFalso,
  type MarcadorFalso,
} from "./leafletFalsoDePrueba";

export {
  crearMapaFalso,
  crearMarcadorFalso,
  type ElementoFalso,
  type MapaFalso,
  type MarcadorFalso,
} from "./leafletFalsoDePrueba";

import { HECHO_DE_REPORTE, marcadorDe } from "./mapaDePrueba";
import { type ControlDelMapa, prepararMapaOperativo } from "./mapaLeaflet";

/**
 * El doble de Leaflet que comparten los tests del mapa. Vive en un
 * `*DePrueba.ts` y no en cada suite por la metrica de lineas por archivo
 * (`AGENTS.md`): la vista acotada, la seleccion y la agrupacion necesitan el
 * mismo mapa falso, y copiarlo en cada una era la unica otra salida.
 */
export const MARCADOR = marcadorDe([HECHO_DE_REPORTE], {
  clave: "calle-1",
  orden: 1,
});

type Datos = {
  marcadores?: readonly MarcadorDeMapa[];
  caja?: CajaDeMapa | null;
  zoom?: number;
  onSeleccion?: (clave: string) => void;
  onTileError?: () => void;
  onUbicacionFallida?: (mensaje: string) => void;
  onMedida?: (medida: unknown) => void;
  cargarCalor?: () => Promise<FabricaDeCalor>;
};

export type CapaDeTilesFalsa = {
  url: string;
  opciones: Record<string, unknown>;
  on: ReturnType<typeof vi.fn>;
  addTo: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
};

export type Montaje = {
  /** Las figuras que siguen puestas en el mapa, por tipo. */
  figuras: (tipo: string) => readonly FiguraFalsa[];
  control: ControlDelMapa;
  /** Cada capa de tiles que se pidio, en orden. */
  tiles: readonly CapaDeTilesFalsa[];
  leaflet: typeof import("leaflet");
  mapa: MapaFalso;
  capa: {
    addTo: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    clearLayers: ReturnType<typeof vi.fn>;
  };
  elemento: HTMLDivElement;
  /** Cada pin que se creo, de todos los dibujos, en orden. */
  pines: readonly MarcadorFalso[];
  onSeleccion: (clave: string) => void;
};

/** Monta el mapa con marcadores falsos y devuelve lo que cada test mira. */
export const montarMapa = (datos: Datos = {}): Montaje => {
  const mapa = crearMapaFalso(datos.zoom ?? 13);
  const tiles: CapaDeTilesFalsa[] = [];
  const capa = {
    addTo: vi.fn(() => capa),
    remove: vi.fn(() => capa),
    clearLayers: vi.fn(() => capa),
  };
  const pines: MarcadorFalso[] = [];
  const figuras: FiguraFalsa[] = [];
  const figura = fabricaDeFiguras(figuras);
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
    control: { scale: vi.fn(() => ({ addTo: vi.fn() })) },
    circle: vi.fn(figura("circle")),
    circleMarker: vi.fn(figura("circleMarker")),
    polyline: vi.fn(figura("polyline")),
    polygon: vi.fn(figura("polygon")),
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
    onUbicacionFallida: datos.onUbicacionFallida ?? vi.fn(),
    onMedida: datos.onMedida ?? vi.fn(),
    ...(datos.cargarCalor ? { cargarCalor: datos.cargarCalor } : {}),
    onSeleccion,
  });
  control.dibujar(datos.marcadores ?? [MARCADOR]);

  return {
    figuras: (tipo) => enMapa(figuras).filter((f) => f.tipo === tipo),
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
