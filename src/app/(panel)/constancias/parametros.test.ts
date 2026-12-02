import { describe, expect, it } from "vitest";
import { leerParametros } from "./parametros";

describe("leerParametros", () => {
  /**
   * El caso que corrigio GGA en `reportes/parametros.ts`, replicado aca:
   * `FiltrosDeConstancias` manda q/estado en un solo form. Buscador vacio ->
   * q="" en el GET. Con un `.safeParse()` de todo el objeto, esa ""
   * invalidaba tambien `estado`.
   */
  it("una q vacia no descarta el filtro de estado", () => {
    const parametros = leerParametros({ q: "", estado: "VIGENTE" });

    expect(parametros.filtros.estado).toBe("VIGENTE");
    expect(parametros.q).toBeUndefined();
  });

  it("un estado vacio (opcion Todos) no descarta la busqueda de texto", () => {
    const parametros = leerParametros({ estado: "", q: "Poot" });

    expect(parametros.filtros.estado).toBeUndefined();
    expect(parametros.q).toBe("Poot");
  });

  it("estado=a&estado=b (string[]) cae a undefined sin romper q", () => {
    const parametros = leerParametros({ estado: ["a", "b"], q: "Poot" });

    expect(parametros.filtros.estado).toBeUndefined();
    expect(parametros.q).toBe("Poot");
  });

  it("ordenar valido arma el orden con direccion por defecto asc", () => {
    const parametros = leerParametros({ ordenar: "folio" });

    expect(parametros.orden).toEqual({ campo: "folio", direccion: "asc" });
  });

  it("sin ordenar no hay orden, aunque venga direccion", () => {
    const parametros = leerParametros({ direccion: "desc" });

    expect(parametros.orden).toBeUndefined();
  });

  it("lee tipo y rango de fechas", () => {
    const { filtros } = leerParametros({
      tipo: "ORIGEN",
      desde: "2026-01-01",
      hasta: "2026-01-31",
    });

    expect(filtros).toEqual({
      tipo: "ORIGEN",
      desde: "2026-01-01",
      hasta: "2026-01-31",
    });
  });

  it("un tipo o una fecha que no existen caen solos", () => {
    const { filtros } = leerParametros({
      tipo: "BUENA_CONDUCTA",
      desde: "2026-02-30",
      hasta: "2026-03-01",
      estado: "VIGENTE",
    });

    expect(filtros).toEqual({ estado: "VIGENTE", hasta: "2026-03-01" });
  });

  // Un rango escrito al reves pide lo mismo que al derecho.
  it("un rango al reves se invierte", () => {
    const { filtros } = leerParametros({
      desde: "2026-05-01",
      hasta: "2026-04-01",
    });

    expect(filtros).toEqual({ desde: "2026-04-01", hasta: "2026-05-01" });
  });

  it("sin parametros, todo cae a sus defaults", () => {
    const parametros = leerParametros({});

    expect(parametros).toEqual({
      filtros: {},
      q: undefined,
      limite: undefined,
      orden: undefined,
      error: undefined,
    });
  });
});
