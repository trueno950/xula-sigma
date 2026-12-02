import { describe, expect, it } from "vitest";
import { filtrosDeViajesDe } from "./parametros";

const UNIDAD = "33333333-3333-4333-8333-333333333333";

describe("filtros del historial de viajes", () => {
  it("lee unidad, chofer, estado y rango", () => {
    expect(
      filtrosDeViajesDe({
        vehiculoId: UNIDAD,
        choferId: UNIDAD,
        estado: "cerrados",
        desde: "2026-11-01",
        hasta: "2026-11-30",
      }),
    ).toEqual({
      vehiculoId: UNIDAD,
      choferId: UNIDAD,
      estado: "cerrados",
      desde: "2026-11-01",
      hasta: "2026-11-30",
    });
  });

  it("descarta lo que no es valido como si no viniera", () => {
    expect(
      filtrosDeViajesDe({
        vehiculoId: "no-es-uuid",
        estado: "perdidos",
        desde: "2026-02-30",
        hasta: ["2026-01-01", "2026-01-02"],
      }),
    ).toEqual({});
  });

  it("el formulario enviado sin tocar manda todo vacio y no filtra nada", () => {
    expect(
      filtrosDeViajesDe({
        vehiculoId: "",
        choferId: "",
        estado: "",
        desde: "",
        hasta: "",
      }),
    ).toEqual({});
  });

  it("un rango al reves se invierte", () => {
    expect(
      filtrosDeViajesDe({ desde: "2026-11-30", hasta: "2026-11-01" }),
    ).toEqual({
      desde: "2026-11-01",
      hasta: "2026-11-30",
    });
  });
});
