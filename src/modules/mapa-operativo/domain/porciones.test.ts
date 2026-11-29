import { describe, expect, it } from "vitest";
import { porcionesDeEstado, tieneVariosTipos } from "./porciones";

describe("porcionesDeEstado (S5)", () => {
  it("cuenta cuantos hechos hay de cada color, en el orden en que aparecen", () => {
    expect(
      porcionesDeEstado(["#b45309", "#7c3aed", "#b45309", "#1d4ed8"]),
    ).toEqual([
      { color: "#b45309", conteo: 2 },
      { color: "#7c3aed", conteo: 1 },
      { color: "#1d4ed8", conteo: 1 },
    ]);
  });

  it("una calle con un solo estado es una sola porcion", () => {
    expect(porcionesDeEstado(["#b45309", "#b45309"])).toEqual([
      { color: "#b45309", conteo: 2 },
    ]);
  });

  it("sin hechos no hay porciones", () => {
    expect(porcionesDeEstado([])).toEqual([]);
  });
});

describe("tieneVariosTipos (S7)", () => {
  it("dos iconos distintos son varios tipos", () => {
    expect(tieneVariosTipos(["BACHE", "OBRA"])).toBe(true);
  });

  it("el mismo icono repetido es un solo tipo", () => {
    expect(tieneVariosTipos(["BACHE", "BACHE"])).toBe(false);
    expect(tieneVariosTipos(["BACHE"])).toBe(false);
  });
});
