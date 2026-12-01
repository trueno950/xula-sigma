import { vi } from "vitest";

/**
 * Las piezas sueltas del doble de Leaflet: el mapa, el marcador y las figuras
 * que dibujan las herramientas. `mapaLeafletDePrueba.ts` las arma en un
 * montaje; viven aparte por la metrica de lineas por archivo (`AGENTS.md`).
 */
export type ElementoFalso = {
  dataset: Record<string, string>;
  style: Record<string, string>;
};

export type MarcadorFalso = {
  bindPopup: (html: string) => MarcadorFalso;
  bindTooltip: (texto: string, opciones: unknown) => MarcadorFalso;
  addTo: () => MarcadorFalso;
  on: (evento: string, escucha: () => void) => MarcadorFalso;
  getElement: () => ElementoFalso;
  openPopup: () => MarcadorFalso;
  closePopup: () => MarcadorFalso;
  disparar: (evento: string) => void;
};

type Escucha = (datos?: unknown) => void;

const PIXELES_POR_GRADO = 256 / 360;

/**
 * `project` es una proyeccion lineal con la escala de Leaflet en el ecuador
 * -256 px por vuelta completa al zoom 0, el doble por cada nivel-. Alcanza
 * para que la distancia en pantalla entre dos calles dependa del zoom, que es
 * lo que la agrupacion mira.
 */
export const crearMapaFalso = (zoomDeLaCaja = 13) => {
  const escuchas = new Map<string, Escucha[]>();
  let zoom = zoomDeLaCaja;
  const disparar = (evento: string, datos?: unknown) => {
    for (const escucha of escuchas.get(evento) ?? []) escucha(datos);
  };
  const contenedor = { style: {} as Record<string, string> };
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
    locate: vi.fn(),
    getContainer: () => contenedor,
    disparar,
  };
  return mapa;
};

export type MapaFalso = ReturnType<typeof crearMapaFalso>;

export const crearMarcadorFalso = (elemento: ElementoFalso): MarcadorFalso => {
  const escuchas: Record<string, () => void> = {};
  const marcador = {} as MarcadorFalso;
  marcador.bindPopup = vi.fn(() => marcador);
  marcador.bindTooltip = vi.fn(() => marcador);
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

/** Un circulo, una linea o un poligono: lo que dibujan las herramientas. */
export type FiguraFalsa = {
  tipo: string;
  coordenadas: unknown;
  opciones: Record<string, unknown>;
  addTo: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
};

export const enMapa = (figuras: readonly FiguraFalsa[]) =>
  figuras.filter(
    (figura) =>
      figura.addTo.mock.calls.length > figura.remove.mock.calls.length,
  );

/** Una fabrica de figuras falsas que anota cada una en `figuras`. */
export const fabricaDeFiguras =
  (figuras: FiguraFalsa[]) =>
  (tipo: string) =>
  (coordenadas: unknown, opciones: Record<string, unknown> = {}) => {
    const nueva: FiguraFalsa = {
      tipo,
      coordenadas,
      opciones,
      addTo: vi.fn(() => nueva),
      remove: vi.fn(() => nueva),
    };
    figuras.push(nueva);
    return nueva;
  };
