import type { Map as LeafletMap } from "leaflet";
import type { MarcadorDeMapa } from "../domain";

/** `[latitud, longitud, intensidad]`, la forma que pide `leaflet.heat`. */
export type PuntoDeCalor = [number, number, number];

type CapaDeCalor = {
  addTo(mapa: LeafletMap): unknown;
  remove(): unknown;
  setLatLngs(puntos: PuntoDeCalor[]): unknown;
};

export type FabricaDeCalor = (puntos: PuntoDeCalor[]) => CapaDeCalor;

/**
 * Cada calle pesa lo que suman sus hechos: diez reportes en una calle
 * calientan mas que uno. Es lo que ya filtra la pantalla -tipo, estado,
 * «Mostrar»-, asi que el calor dice lo mismo que los pines.
 */
export const puntosDeCalor = (
  marcadores: readonly MarcadorDeMapa[],
): PuntoDeCalor[] =>
  marcadores.map((marcador) => [
    marcador.punto.latitud,
    marcador.punto.longitud,
    marcador.hechos.length,
  ]);

/**
 * Se importa al prender la capa: quien no usa el calor no baja el codigo.
 *
 * `maxZoom: 1` porque `leaflet.heat` 1.0.1 divide la intensidad por
 * `2 ** (maxZoom - zoom)` (`src/HeatLayer.js:181`): con el zoom maximo del
 * mapa, a zoom 13 el calor seria 64 veces mas tenue que a zoom 19. Aca una
 * calle pesa lo que suman sus hechos, a cualquier zoom.
 */
export async function cargarCalor(): Promise<FabricaDeCalor> {
  const { HeatLayer } = await import("leaflet.heat");
  // Sus tipos declaran `HeatLayer extends L.Layer<...>`, la `Layer` generica
  // de Leaflet 2; con `@types/leaflet` 1.9 la base no resuelve y TypeScript
  // no ve `addTo` ni `remove`. En ejecucion es una capa de 1.9 -su
  // `peerDependencies` acepta `^1.9.0`- y el E2E la prende y la apaga.
  return (puntos) =>
    new HeatLayer(puntos, {
      radius: 32,
      blur: 24,
      minOpacity: 0.35,
      maxZoom: 1,
      max: Math.max(1, ...puntos.map(([, , intensidad]) => intensidad)),
    }) as unknown as CapaDeCalor;
}

type Opciones = {
  mapa: LeafletMap;
  cargar: () => Promise<FabricaDeCalor>;
  onFallo: () => void;
};

/**
 * La capa de calor se carga la primera vez que se prende: quien no la usa no
 * baja el complemento. `mostrar(null)` la apaga.
 */
export function crearCalor({ mapa, cargar, onFallo }: Opciones) {
  let fabrica: Promise<FabricaDeCalor> | null = null;
  let capa: CapaDeCalor | null = null;
  let deseado: PuntoDeCalor[] | null = null;

  const aplicar = (crear: FabricaDeCalor) => {
    if (deseado === null) {
      capa?.remove();
      return;
    }
    if (!capa) capa = crear(deseado);
    else capa.setLatLngs(deseado);
    capa.addTo(mapa);
  };

  return {
    mostrar(marcadores: readonly MarcadorDeMapa[] | null) {
      deseado = marcadores === null ? null : puntosDeCalor(marcadores);
      if (deseado === null && !capa) return;
      fabrica ??= cargar();
      fabrica.then(aplicar, onFallo);
    },
  };
}
