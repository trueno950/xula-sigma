import { describe, expect, it } from "vitest";
import { nombresDelMunicipio } from "./nombreDelMunicipio";

// `ayuntamientos.nombre` llega de las dos formas: el seed de desarrollo
// guarda «Tepakán» y el de los E2E el nombre oficial completo.
describe("nombresDelMunicipio", () => {
  it("con el nombre solo arma la institucion", () => {
    expect(nombresDelMunicipio("Tepakán")).toEqual({
      institucion: "H. Ayuntamiento de Tepakán",
      municipio: "Tepakán",
    });
  });

  it("con el nombre oficial no repite el prefijo ni el estado", () => {
    expect(
      nombresDelMunicipio(
        "H. Ayuntamiento de Motul de Carrillo Puerto, Yucatán",
      ),
    ).toEqual({
      institucion: "H. Ayuntamiento de Motul de Carrillo Puerto",
      municipio: "Motul de Carrillo Puerto",
    });
  });

  it("reconoce el prefijo sin importar mayusculas ni el punto", () => {
    expect(nombresDelMunicipio("h ayuntamiento de Ticul").municipio).toBe(
      "Ticul",
    );
  });
});
