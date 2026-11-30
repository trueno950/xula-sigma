import { describe, expect, it, vi } from "vitest";
import { MARCADOR, montarMapa } from "./mapaLeafletDePrueba";
import {
  MENSAJE_FUERA_DEL_TERRITORIO,
  MENSAJE_SIN_UBICACION,
} from "./ubicacionLeaflet";

const en = (lat: number, lng: number) => ({ latlng: { lat, lng } });
const { latitud, longitud } = MARCADOR.punto;

describe("prepararMapaOperativo: escala", () => {
  it("muestra la escala solo en metros", () => {
    const { leaflet } = montarMapa();

    expect(leaflet.control.scale).toHaveBeenCalledWith(
      expect.objectContaining({ imperial: false, metric: true }),
    );
  });
});

describe("prepararMapaOperativo: mi ubicacion", () => {
  it("pedir la ubicacion la busca con precision alta", () => {
    const { control, mapa } = montarMapa();

    control.ubicar();

    expect(mapa.locate).toHaveBeenCalledWith(
      expect.objectContaining({ enableHighAccuracy: true }),
    );
  });

  it("dentro del territorio la marca con su margen de error y acerca", () => {
    const { mapa, figuras } = montarMapa();

    mapa.disparar("locationfound", { ...en(latitud, longitud), accuracy: 30 });

    expect(figuras("circle")).toHaveLength(1);
    expect(figuras("circle")[0]?.opciones.radius).toBe(30);
    expect(figuras("circleMarker")).toHaveLength(1);
    expect(mapa.setView).toHaveBeenCalled();
  });

  it("una segunda lectura mueve la marca en vez de sumar otra", () => {
    const { mapa, figuras } = montarMapa();

    mapa.disparar("locationfound", { ...en(latitud, longitud), accuracy: 30 });
    mapa.disparar("locationfound", { ...en(latitud, longitud), accuracy: 10 });

    expect(figuras("circleMarker")).toHaveLength(1);
    expect(figuras("circle")[0]?.opciones.radius).toBe(10);
  });

  it("fuera del territorio lo avisa y no dibuja nada", () => {
    const onUbicacionFallida = vi.fn();
    const { mapa, figuras } = montarMapa({ onUbicacionFallida });

    mapa.disparar("locationfound", { ...en(19.43, -99.13), accuracy: 30 });

    expect(onUbicacionFallida).toHaveBeenCalledWith(
      MENSAJE_FUERA_DEL_TERRITORIO,
    );
    expect(figuras("circleMarker")).toHaveLength(0);
  });

  it("si el navegador la niega lo avisa", () => {
    const onUbicacionFallida = vi.fn();
    const { mapa } = montarMapa({ onUbicacionFallida });

    mapa.disparar("locationerror", { message: "User denied Geolocation" });

    expect(onUbicacionFallida).toHaveBeenCalledWith(MENSAJE_SIN_UBICACION);
  });
});

describe("prepararMapaOperativo: medir", () => {
  it("sin medir, un clic en el mapa no marca nada", () => {
    const onMedida = vi.fn();
    const { mapa, figuras } = montarMapa({ onMedida });

    mapa.disparar("click", en(latitud, longitud));

    expect(figuras("polyline")).toHaveLength(0);
    expect(onMedida).not.toHaveBeenCalled();
  });

  it("midiendo, cada clic suma un punto y dice la distancia y el area", () => {
    const onMedida = vi.fn();
    const { control, mapa, figuras } = montarMapa({ onMedida });

    control.medir(true);
    mapa.disparar("click", en(latitud, longitud));
    mapa.disparar("click", en(latitud + 0.001, longitud));
    mapa.disparar("click", en(latitud + 0.001, longitud + 0.001));

    expect(figuras("polyline")).toHaveLength(1);
    expect(figuras("polygon")).toHaveLength(1);
    expect(onMedida).toHaveBeenLastCalledWith({
      puntos: 3,
      distancia: expect.stringMatching(/^\d+ m$/),
      area: expect.stringMatching(/^\d+ m²$/),
    });
    expect(mapa.getContainer().style.cursor).toBe("crosshair");
  });

  it("dejar de medir borra la medida y devuelve el cursor", () => {
    const onMedida = vi.fn();
    const { control, mapa, figuras } = montarMapa({ onMedida });

    control.medir(true);
    mapa.disparar("click", en(latitud, longitud));
    mapa.disparar("click", en(latitud + 0.001, longitud));
    control.medir(false);

    expect(figuras("polyline")).toHaveLength(0);
    expect(onMedida).toHaveBeenLastCalledWith(null);
    expect(mapa.getContainer().style.cursor).toBe("");
  });
});

describe("prepararMapaOperativo: capas", () => {
  it("apagar los pines quita su capa y prenderlos la devuelve", () => {
    const { control, capa } = montarMapa();

    control.capas({ pines: false, nombres: false, calor: false });
    expect(capa.remove).toHaveBeenCalledTimes(1);

    control.capas({ pines: true, nombres: false, calor: false });
    expect(capa.addTo).toHaveBeenCalledTimes(2);
  });

  it("los nombres prendidos ponen el nombre de cada calle fijo junto a su pin", () => {
    const { control, pines } = montarMapa();

    control.capas({ pines: true, nombres: true, calor: false });

    expect(pines.at(-1)?.bindTooltip).toHaveBeenCalledWith(
      MARCADOR.calleNombre,
      expect.objectContaining({ permanent: true }),
    );
  });
});
