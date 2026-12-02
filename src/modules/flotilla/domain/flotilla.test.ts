import { describe, expect, it } from "vitest";
import {
  ETIQUETA_DE_MOTIVO_DE_VIAJE,
  ETIQUETA_DE_TIPO_DE_VEHICULO,
  KmDeLlegadaMenorError,
  KmDeSalidaMenorError,
  kmRecorridos,
  MOTIVOS_DE_VIAJE,
  TIPOS_DE_VEHICULO,
  ultimoKmConocido,
  validarRegreso,
  validarSalida,
} from ".";

describe("catalogos de flotilla", () => {
  it("cada tipo de vehiculo y cada motivo de viaje tiene su etiqueta", () => {
    for (const tipo of TIPOS_DE_VEHICULO) {
      expect(ETIQUETA_DE_TIPO_DE_VEHICULO[tipo]).toBeTruthy();
    }
    for (const motivo of MOTIVOS_DE_VIAJE) {
      expect(ETIQUETA_DE_MOTIVO_DE_VIAJE[motivo]).toBeTruthy();
    }
  });
});

describe("ultimo km conocido del vehiculo", () => {
  it("sin viajes cerrados es el odometro inicial", () => {
    expect(ultimoKmConocido({ odometroInicial: 1200, llegadas: [] })).toBe(
      1200,
    );
  });

  it("con viajes cerrados es la llegada mas alta", () => {
    expect(
      ultimoKmConocido({ odometroInicial: 1200, llegadas: [1250, 1310, 1280] }),
    ).toBe(1310);
  });
});

describe("salida de un viaje", () => {
  it("acepta salir con el mismo km o uno mayor que el ultimo conocido", () => {
    expect(() =>
      validarSalida({ ultimoKm: 1310, kmSalida: 1310 }),
    ).not.toThrow();
    expect(() =>
      validarSalida({ ultimoKm: 1310, kmSalida: 1400 }),
    ).not.toThrow();
  });

  it("rechaza un odometro que retrocede", () => {
    expect(() => validarSalida({ ultimoKm: 1310, kmSalida: 1300 })).toThrow(
      KmDeSalidaMenorError,
    );
  });
});

describe("regreso de un viaje", () => {
  it("acepta llegar con el mismo km o uno mayor que el de salida", () => {
    expect(() =>
      validarRegreso({ kmSalida: 1310, kmLlegada: 1310 }),
    ).not.toThrow();
    expect(() =>
      validarRegreso({ kmSalida: 1310, kmLlegada: 1355 }),
    ).not.toThrow();
  });

  it("rechaza llegar con menos km que los de salida", () => {
    expect(() => validarRegreso({ kmSalida: 1310, kmLlegada: 1309 })).toThrow(
      KmDeLlegadaMenorError,
    );
  });

  it("los km recorridos son la llegada menos la salida, o nada si sigue abierto", () => {
    expect(kmRecorridos({ kmSalida: 1310, kmLlegada: 1355 })).toBe(45);
    expect(kmRecorridos({ kmSalida: 1310, kmLlegada: null })).toBeNull();
  });
});
