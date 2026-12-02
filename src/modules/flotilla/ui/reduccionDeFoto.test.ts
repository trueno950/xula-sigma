import { describe, expect, it } from "vitest";
import { LADO_MAYOR, medidaReducida } from "./reduccionDeFoto";

describe("medidaReducida", () => {
  it("lleva el lado mayor a 1600 y conserva la proporcion", () => {
    expect(LADO_MAYOR).toBe(1600);
    expect(medidaReducida({ ancho: 4000, alto: 3000 })).toEqual({
      ancho: 1600,
      alto: 1200,
    });
    expect(medidaReducida({ ancho: 3000, alto: 4000 })).toEqual({
      ancho: 1200,
      alto: 1600,
    });
  });

  it("una foto que ya es chica no se agranda", () => {
    expect(medidaReducida({ ancho: 800, alto: 600 })).toEqual({
      ancho: 800,
      alto: 600,
    });
  });
});
