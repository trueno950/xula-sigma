import type {
  Map as LeafletMap,
  LeafletMouseEvent,
  Polygon,
  Polyline,
} from "leaflet";
import type { PuntoDeMapa } from "../domain";
import {
  areaDePoligono,
  distanciaDeRecorrido,
  textoDeArea,
  textoDeDistancia,
} from "./medidas";

/** Lo que la pantalla muestra mientras se mide. */
export type Medida = {
  puntos: number;
  distancia: string;
  /** `null` con menos de tres puntos: una linea no tiene area. */
  area: string | null;
};

type Opciones = {
  leaflet: typeof import("leaflet");
  mapa: LeafletMap;
  onMedida: (medida: Medida | null) => void;
};

export type Medicion = {
  /** Apagar borra lo medido: cada medicion empieza de cero. */
  activar(activa: boolean): void;
};

const COLOR = "#945000";

/**
 * Medir (S7 de `herramientas-del-mapa`), sin complemento: cada clic en el
 * mapa suma un punto, la linea dice el largo del recorrido y, desde el tercer
 * punto, el poligono cerrado dice el area -el bacheo se presupuesta en m²-.
 */
export function crearMedicion({ leaflet, mapa, onMedida }: Opciones): Medicion {
  let activa = false;
  let puntos: PuntoDeMapa[] = [];
  let linea: Polyline | null = null;
  let area: Polygon | null = null;

  const pintar = () => {
    linea?.remove();
    area?.remove();
    linea = null;
    area = null;
    if (puntos.length === 0) {
      onMedida(null);
      return;
    }
    const coordenadas = puntos.map(
      (p) => [p.latitud, p.longitud] as [number, number],
    );
    linea = leaflet
      .polyline(coordenadas, { color: COLOR, weight: 3, dashArray: "6 6" })
      .addTo(mapa);
    const metrosCuadrados = areaDePoligono(puntos);
    if (metrosCuadrados !== null) {
      area = leaflet
        .polygon(coordenadas, { color: COLOR, weight: 0, fillOpacity: 0.15 })
        .addTo(mapa);
    }
    onMedida({
      puntos: puntos.length,
      distancia: textoDeDistancia(distanciaDeRecorrido(puntos)),
      area: metrosCuadrados === null ? null : textoDeArea(metrosCuadrados),
    });
  };

  mapa.on("click", (evento: LeafletMouseEvent) => {
    if (!activa) return;
    puntos = [
      ...puntos,
      { latitud: evento.latlng.lat, longitud: evento.latlng.lng },
    ];
    pintar();
  });

  return {
    activar(nueva) {
      activa = nueva;
      mapa.getContainer().style.cursor = nueva ? "crosshair" : "";
      if (!nueva && puntos.length > 0) {
        puntos = [];
        pintar();
      }
    },
  };
}
