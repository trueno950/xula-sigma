import { describe, expect, it } from "vitest";
import { reporteQuedaResuelto } from "./cierreDelReporte";

describe("reporteQuedaResuelto", () => {
  it("con una obra todavia abierta, el reporte no se resuelve", () => {
    expect(reporteQuedaResuelto(["FINALIZADA", "EN_EJECUCION"])).toBe(false);
    expect(reporteQuedaResuelto(["FINALIZADA", "PLANIFICADA"])).toBe(false);
  });

  it("sin obras abiertas y con una finalizada, se resuelve", () => {
    expect(reporteQuedaResuelto(["FINALIZADA"])).toBe(true);
    expect(reporteQuedaResuelto(["FINALIZADA", "CANCELADA"])).toBe(true);
  });

  it("si todas se cancelaron, el reporte sigue abierto", () => {
    expect(reporteQuedaResuelto(["CANCELADA", "CANCELADA"])).toBe(false);
  });

  it("sin obras no hay nada que resuelva el reporte", () => {
    expect(reporteQuedaResuelto([])).toBe(false);
  });
});
