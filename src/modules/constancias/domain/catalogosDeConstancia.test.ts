import { describe, expect, it } from "vitest";
import {
  ETIQUETA_DE_FIN_DE_BAJOS_RECURSOS,
  ETIQUETA_DE_PARENTESCO,
  ETIQUETA_DE_TIPO_DE_DOCUMENTO,
  FINES_DE_BAJOS_RECURSOS,
  PARENTESCOS,
  TIPOS_DE_DOCUMENTO,
} from ".";

describe("etiquetas de los catalogos de constancias", () => {
  it.each(TIPOS_DE_DOCUMENTO)("el tipo %s tiene nombre", (tipo) => {
    expect(ETIQUETA_DE_TIPO_DE_DOCUMENTO[tipo]).toMatch(/^Constancia de /);
  });

  it.each(FINES_DE_BAJOS_RECURSOS)("el fin %s tiene texto", (fin) => {
    expect(ETIQUETA_DE_FIN_DE_BAJOS_RECURSOS[fin].length).toBeGreaterThan(0);
  });

  it.each(PARENTESCOS)("el parentesco %s tiene texto", (parentesco) => {
    expect(ETIQUETA_DE_PARENTESCO[parentesco].length).toBeGreaterThan(0);
  });

  // Regla 9 de AGENTS.md: el fin y el parentesco son categorias cerradas;
  // un `OTRO` invitaria a escribir el motivo real en texto libre.
  it("ni el fin ni el parentesco ofrecen un OTRO", () => {
    expect(FINES_DE_BAJOS_RECURSOS).not.toContain("OTRO");
    expect(PARENTESCOS).not.toContain("OTRO");
  });
});
