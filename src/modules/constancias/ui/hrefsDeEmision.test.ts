import { describe, expect, it } from "vitest";
import { hrefDeEmision } from "./hrefsDeEmision";

describe("hrefDeEmision", () => {
  it("vecindad conserva el enlace de siempre", () => {
    expect(hrefDeEmision({ personaId: "p-1", tipo: "VECINDAD" })).toBe(
      "/constancias/emitir?personaId=p-1",
    );
  });

  it("lleva el tipo y el dependiente elegidos", () => {
    expect(
      hrefDeEmision({
        personaId: "p-1",
        tipo: "DEPENDENCIA_ECONOMICA",
        dependienteId: "p-2",
      }),
    ).toBe(
      "/constancias/emitir?personaId=p-1&tipo=DEPENDENCIA_ECONOMICA&dependienteId=p-2",
    );
  });
});
