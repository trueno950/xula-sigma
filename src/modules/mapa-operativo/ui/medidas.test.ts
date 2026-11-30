import { describe, expect, it } from "vitest";
import {
  areaDePoligono,
  distanciaDeRecorrido,
  textoDeArea,
  textoDeDistancia,
} from "./medidas";

// Un grado de latitud mide ~111.2 km en cualquier lugar; uno de longitud,
// ~111.2 km por el coseno de la latitud. En Motul (21° N) es ~103.8 km.
const MOTUL = { latitud: 21.0956, longitud: -89.2836 };
const alNorte = (metros: number) => ({
  latitud: MOTUL.latitud + metros / 111_195,
  longitud: MOTUL.longitud,
});
const alEste = (metros: number, desde = MOTUL) => ({
  latitud: desde.latitud,
  longitud:
    desde.longitud +
    metros / (111_195 * Math.cos((desde.latitud * Math.PI) / 180)),
});

describe("medidas sobre el mapa", () => {
  it("sin dos puntos no hay distancia", () => {
    expect(distanciaDeRecorrido([])).toBe(0);
    expect(distanciaDeRecorrido([MOTUL])).toBe(0);
  });

  it("la distancia suma cada tramo del recorrido", () => {
    const recorrido = [MOTUL, alNorte(100), alEste(50, alNorte(100))];

    expect(distanciaDeRecorrido(recorrido)).toBeCloseTo(150, 0);
  });

  it("el area de un cuadrado de 100 m de lado es 10 000 m²", () => {
    const norte = alNorte(100);
    const cuadrado = [MOTUL, norte, alEste(100, norte), alEste(100)];

    expect(areaDePoligono(cuadrado) ?? 0).toBeGreaterThan(9_900);
    expect(areaDePoligono(cuadrado) ?? 0).toBeLessThan(10_100);
  });

  it("con menos de tres puntos no hay area", () => {
    expect(areaDePoligono([MOTUL, alNorte(10)])).toBeNull();
  });

  it.each([
    [0, "0 m"],
    [12.4, "12 m"],
    [999.6, "1.00 km"],
    [1_520, "1.52 km"],
  ])("la distancia %s se lee %s", (metros, texto) => {
    expect(textoDeDistancia(metros)).toBe(texto);
  });

  it.each([
    [340.2, "340 m²"],
    [12_000, "1.20 ha"],
  ])("el area %s se lee %s", (metros, texto) => {
    expect(textoDeArea(metros)).toBe(texto);
  });
});
