import { describe, expect, it } from "vitest";
import { TIPOS_DE_DOCUMENTO, VERSION_ACTUAL } from "../../domain";
import { ConstanciaDeVecindadV1 } from "./ConstanciaDeVecindadV1";
import { HojaOficial } from "./HojaOficial";
import { PLANTILLAS } from "./registro";

describe("PLANTILLAS", () => {
  it.each(TIPOS_DE_DOCUMENTO)(
    "lo que se emite de %s sale en la hoja oficial",
    (tipo) => {
      expect(PLANTILLAS[VERSION_ACTUAL[tipo]]).toBe(HojaOficial);
    },
  );

  // S4 de `constancias-tipos`: lo ya emitido se reimprime como salio.
  it("vecindad-v1 sigue registrada con su plantilla original", () => {
    expect(PLANTILLAS["vecindad-v1"]).toBe(ConstanciaDeVecindadV1);
  });
});
