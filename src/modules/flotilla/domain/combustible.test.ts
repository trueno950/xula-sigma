import { describe, expect, it } from "vitest";
import { KmDeCargaMenorError, rendimientoDeCargas, validarCarga } from ".";

describe("km de una carga", () => {
  it("no puede ser menor que el ultimo km conocido de la unidad", () => {
    expect(() => validarCarga({ ultimoKm: 12_500, km: 12_499 })).toThrow(
      KmDeCargaMenorError,
    );
  });

  it("igual o mayor al ultimo km conocido se acepta", () => {
    expect(() => validarCarga({ ultimoKm: 12_500, km: 12_500 })).not.toThrow();
    expect(() => validarCarga({ ultimoKm: 12_500, km: 12_900 })).not.toThrow();
  });
});

describe("rendimiento entre cargas", () => {
  it("la primera carga de una unidad no tiene rendimiento", () => {
    expect(rendimientoDeCargas([{ km: 1000, litros: 40 }])).toEqual([
      { rendimiento: null, bajoPromedio: false },
    ]);
  });

  it("es lo recorrido desde la carga anterior entre los litros de esta", () => {
    const [, segunda] = rendimientoDeCargas([
      { km: 1000, litros: 40 },
      { km: 1400, litros: 50 },
    ]);

    expect(segunda?.rendimiento).toBe(8);
  });

  it("marca la carga bajo el 75% del promedio de sus anteriores", () => {
    const cargas = [
      { km: 0, litros: 40 },
      { km: 400, litros: 40 },
      { km: 800, litros: 40 },
      { km: 1200, litros: 40 },
      // 10 km/l de promedio; 7.4 es menos del 75%.
      { km: 1570, litros: 50 },
    ];

    expect(rendimientoDeCargas(cargas).map((c) => c.bajoPromedio)).toEqual([
      false,
      false,
      false,
      false,
      true,
    ]);
  });

  it("justo en el 75% del promedio no se marca", () => {
    const cargas = [
      { km: 0, litros: 40 },
      { km: 400, litros: 40 },
      { km: 800, litros: 40 },
      { km: 1200, litros: 40 },
      { km: 1500, litros: 40 },
    ];

    expect(rendimientoDeCargas(cargas).at(-1)?.bajoPromedio).toBe(false);
  });

  it("con menos de tres anteriores con rendimiento no marca nada", () => {
    const cargas = [
      { km: 0, litros: 40 },
      { km: 400, litros: 40 },
      { km: 800, litros: 40 },
      { km: 810, litros: 40 },
    ];

    expect(rendimientoDeCargas(cargas).some((c) => c.bajoPromedio)).toBe(false);
  });
});
