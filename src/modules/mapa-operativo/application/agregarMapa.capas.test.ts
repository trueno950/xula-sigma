import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  calleConPunto,
  contexto,
  crearFuentesDeMapa,
  REPORTE_EN_CALLE,
  REPORTE_SIN_CALLE,
  sembrarHechos,
} from "./agregarMapaDePrueba";

/**
 * S11: las capas del mapa. «Mostrar» deja solo reportes o solo obras, y «Solo
 * atrasados» deja los reportes que pasaron el umbral del municipio. Se
 * aplican en el servidor, antes de contar: la leyenda, el resumen y el panel
 * dicen lo mismo que el mapa.
 */
const hoyEnMeridaMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/lib/fecha", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/lib/fecha")>()),
  hoyEnMerida: hoyEnMeridaMock,
}));

const { crearAgregarMapa } = await import("./agregarMapa");

const fuentes = crearFuentesDeMapa();
const recursos = (
  mapa: Awaited<ReturnType<ReturnType<typeof crearAgregarMapa>>>,
) =>
  [...mapa.marcadores.flatMap((m) => m.hechos), ...mapa.cobertura].map(
    (hecho) => hecho.recurso,
  );

beforeEach(() => {
  sembrarHechos(fuentes);
  hoyEnMeridaMock.mockReturnValue("2026-11-16");
});

describe("agregarMapa: capas (S11)", () => {
  it("sin capa elegida se ven reportes y obras", async () => {
    const mapa = await crearAgregarMapa(fuentes)(contexto, {});

    expect(mapa.conteos).toEqual({ reportes: 2, intervenciones: 1, total: 3 });
  });

  it("«Solo reportes» deja fuera las obras, y los conteos lo dicen", async () => {
    const mapa = await crearAgregarMapa(fuentes)(contexto, {
      recurso: "REPORTE",
    });

    expect(new Set(recursos(mapa))).toEqual(new Set(["REPORTE"]));
    expect(mapa.conteos).toEqual({ reportes: 2, intervenciones: 0, total: 2 });
  });

  it("«Solo obras» deja fuera los reportes", async () => {
    const mapa = await crearAgregarMapa(fuentes)(contexto, {
      recurso: "INTERVENCION",
    });

    expect(new Set(recursos(mapa))).toEqual(new Set(["INTERVENCION"]));
    expect(mapa.conteos).toEqual({ reportes: 0, intervenciones: 1, total: 1 });
    expect(mapa.leyenda.tipos.map((tipo) => tipo.recurso)).toEqual([
      "INTERVENCION",
    ]);
  });

  it("«Solo atrasados» deja solo los reportes que pasaron el umbral", async () => {
    vi.mocked(fuentes.reportesParaMapa).mockResolvedValue([
      {
        id: REPORTE_EN_CALLE,
        folio: "REP-1",
        tipo: "BACHE",
        estado: "RECIBIDO",
        areaResponsable: null,
        calleId: calleConPunto.id,
        lugarId: calleConPunto.lugarId,
        fechaDeRegistro: "2026-11-01",
      },
      {
        id: REPORTE_SIN_CALLE,
        folio: "REP-2",
        tipo: "BACHE",
        estado: "RECIBIDO",
        areaResponsable: null,
        calleId: calleConPunto.id,
        lugarId: calleConPunto.lugarId,
        fechaDeRegistro: "2026-11-15",
      },
    ]);

    const mapa = await crearAgregarMapa(fuentes)(contexto, {
      soloAtrasados: true,
    });

    expect(
      mapa.marcadores.flatMap((m) => m.hechos.map((h) => h.etiqueta)),
    ).toEqual(["REP-1"]);
    expect(mapa.conteos.total).toBe(1);
    expect(mapa.leyenda.atrasados).toBe(1);
  });
});
