import type { PuntoDeMapa } from "../domain";

/** El radio medio de la Tierra que usa Leaflet (`CRS.Earth.R`). */
const RADIO_DE_LA_TIERRA = 6_371_000;

const enRadianes = (grados: number) => (grados * Math.PI) / 180;

/** Haversine: la distancia sobre la esfera entre dos puntos, en metros. */
const distanciaEntre = (a: PuntoDeMapa, b: PuntoDeMapa): number => {
  const dLat = enRadianes(b.latitud - a.latitud);
  const dLon = enRadianes(b.longitud - a.longitud);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(enRadianes(a.latitud)) *
      Math.cos(enRadianes(b.latitud)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * RADIO_DE_LA_TIERRA * Math.asin(Math.sqrt(h));
};

export const distanciaDeRecorrido = (puntos: readonly PuntoDeMapa[]): number =>
  puntos
    .slice(1)
    .reduce(
      (suma, punto, i) =>
        suma + distanciaEntre(puntos[i] as PuntoDeMapa, punto),
      0,
    );

/**
 * El area geodesica del poligono cerrado, en m², con la formula de
 * Chamberlain y Duquette («Some algorithms for polygons on a sphere», JPL,
 * 2007). Para lo que se mide en un municipio -una calle, una manzana- el
 * error frente a un calculo elipsoidal es despreciable.
 */
export const areaDePoligono = (
  puntos: readonly PuntoDeMapa[],
): number | null => {
  if (puntos.length < 3) return null;
  const suma = puntos.reduce((acumulado, punto, i) => {
    const siguiente = puntos[(i + 1) % puntos.length] as PuntoDeMapa;
    return (
      acumulado +
      enRadianes(siguiente.longitud - punto.longitud) *
        (2 +
          Math.sin(enRadianes(punto.latitud)) +
          Math.sin(enRadianes(siguiente.latitud)))
    );
  }, 0);
  return Math.abs((suma * RADIO_DE_LA_TIERRA ** 2) / 2);
};

export const textoDeDistancia = (metros: number): string =>
  Math.round(metros) < 1000
    ? `${Math.round(metros)} m`
    : `${(metros / 1000).toFixed(2)} km`;

export const textoDeArea = (metrosCuadrados: number): string =>
  metrosCuadrados < 10_000
    ? `${Math.round(metrosCuadrados)} m²`
    : `${(metrosCuadrados / 10_000).toFixed(2)} ha`;
