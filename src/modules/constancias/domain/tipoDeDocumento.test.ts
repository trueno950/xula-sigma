import { describe, expect, it } from "vitest";
import {
  PREFIJOS,
  TIPOS_DE_DOCUMENTO,
  VERSION_ACTUAL,
} from "./tipoDeDocumento";

/**
 * Forma de tabla de `roles.test.ts`: se recorre `TIPOS_DE_DOCUMENTO`
 * entero para que un tipo nuevo **falte** en `PREFIJOS` en vez de heredar
 * un prefijo por descarte.
 */
describe("PREFIJOS", () => {
  it.each(TIPOS_DE_DOCUMENTO)("tiene un prefijo definido para %s", (tipo) => {
    expect(typeof PREFIJOS[tipo]).toBe("string");
    expect(PREFIJOS[tipo].length).toBeGreaterThan(0);
  });

  it("VECINDAD usa el prefijo VEC", () => {
    expect(PREFIJOS.VECINDAD).toBe("VEC");
  });

  // El folio impreso es lo que la persona dicta en ventanilla: dos tipos con
  // el mismo prefijo darian dos documentos con el mismo folio.
  it("cada tipo tiene un prefijo distinto", () => {
    const prefijos = TIPOS_DE_DOCUMENTO.map((tipo) => PREFIJOS[tipo]);

    expect(new Set(prefijos).size).toBe(TIPOS_DE_DOCUMENTO.length);
  });

  it("los cinco tipos de constancia existen", () => {
    expect([...TIPOS_DE_DOCUMENTO]).toEqual([
      "VECINDAD",
      "RESIDENCIA",
      "ORIGEN",
      "BAJOS_RECURSOS",
      "DEPENDENCIA_ECONOMICA",
    ]);
  });
});

/**
 * Mismo criterio que `PREFIJOS`, para la version de plantilla que
 * `emitirConstancia` graba en `plantillaVersion` (design.md de
 * `constancias-oficios`, seccion 10: `plantillaVersion: VERSION_ACTUAL[tipo]`).
 * Vive en el dominio -no en `infrastructure/plantillas/registro.ts`- porque
 * `emitirConstancia` (application) la necesita sin poder importar
 * infrastructure; `registro.ts` importa esta misma constante para construir
 * `PLANTILLAS`, asi que el literal `"vecindad-v1"` tiene un solo origen.
 */
describe("VERSION_ACTUAL", () => {
  it.each(TIPOS_DE_DOCUMENTO)("tiene una version definida para %s", (tipo) => {
    expect(typeof VERSION_ACTUAL[tipo]).toBe("string");
    expect(VERSION_ACTUAL[tipo].length).toBeGreaterThan(0);
  });

  // `vecindad-v1` sigue registrada para las constancias ya emitidas (S4 de
  // `constancias-tipos`); las nuevas salen con la hoja oficial.
  it("VECINDAD emite con vecindad-v2", () => {
    expect(VERSION_ACTUAL.VECINDAD).toBe("vecindad-v2");
  });

  it("ninguna version se repite entre tipos", () => {
    const versiones = TIPOS_DE_DOCUMENTO.map((tipo) => VERSION_ACTUAL[tipo]);

    expect(new Set(versiones).size).toBe(TIPOS_DE_DOCUMENTO.length);
  });
});
