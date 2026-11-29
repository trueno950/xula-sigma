import { describe, expect, it } from "vitest";
import { agruparPorCercania } from "./cercania";

const RADIO = 44;

describe("agruparPorCercania (S9)", () => {
  it("dos puntos a menos del radio en pantalla van juntos", () => {
    expect(
      agruparPorCercania(
        [
          { clave: "a", x: 0, y: 0 },
          { clave: "b", x: 30, y: 20 },
        ],
        RADIO,
      ),
    ).toEqual([["a", "b"]]);
  });

  it("dos puntos a mas del radio quedan solos, cada uno en su grupo", () => {
    expect(
      agruparPorCercania(
        [
          { clave: "a", x: 0, y: 0 },
          { clave: "b", x: 45, y: 0 },
        ],
        RADIO,
      ),
    ).toEqual([["a"], ["b"]]);
  });

  it("el radio se mide desde el primero del grupo, no se encadena", () => {
    expect(
      agruparPorCercania(
        [
          { clave: "a", x: 0, y: 0 },
          { clave: "b", x: 40, y: 0 },
          { clave: "c", x: 80, y: 0 },
        ],
        RADIO,
      ),
    ).toEqual([["a", "b"], ["c"]]);
  });

  it("conserva el orden de entrada, que es el de las filas del panel", () => {
    expect(
      agruparPorCercania(
        [
          { clave: "lejos", x: 500, y: 500 },
          { clave: "a", x: 0, y: 0 },
          { clave: "b", x: 10, y: 0 },
        ],
        RADIO,
      ),
    ).toEqual([["lejos"], ["a", "b"]]);
  });

  it("sin puntos no hay grupos", () => {
    expect(agruparPorCercania([], RADIO)).toEqual([]);
  });
});
