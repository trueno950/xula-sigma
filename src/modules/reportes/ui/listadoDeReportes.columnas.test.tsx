import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { estadoDeLista } from "@/shared/ui";
import type { ReporteDeBandeja } from "../application/puertosDeUbicacionesDeReporte";
import { comoReporteId, componerConteos } from "../domain";
import { ListadoDeReportes } from "./ListadoDeReportes";

const reporte: ReporteDeBandeja = {
  id: comoReporteId("11111111-1111-4111-8111-111111111111"),
  folio: "REP-2026-000123",
  tipo: "BACHE",
  estado: "EN_ATENCION",
  areaResponsable: null,
  lugarId: "lugar-1",
  calleId: null,
  referencia: null,
  descripcion: "Bache frente al mercado",
  personaId: null,
  motivoDeRechazo: null,
  duplicadoDeReporteId: null,
  registradoPorUsuarioId: "usuario-1",
  registradoEn: new Date("2026-11-16T18:00:00Z"),
  actualizadoEn: new Date("2026-11-16T18:00:00Z"),
  ubicacion: {
    modo: "CALLE",
    lugar: "Buenavista",
    calleId: "calle-1",
    calle: "Calle 20 x 21 y 23",
    domicilio: null,
    raizId: null,
  },
};

const conteos = componerConteos({
  porEstado: [{ estado: "EN_ATENCION", conteo: 1 }],
  porArea: [],
});

/** Las pistas de la rejilla, en el orden de las columnas. */
const pistas = (): string[] => {
  const html = renderToStaticMarkup(
    <ListadoDeReportes
      reportes={[reporte]}
      hayMas={false}
      estadoDeLista={estadoDeLista({ total: 1 })}
      filtros={{}}
      umbral={7}
      hoy="2026-11-30"
      lugares={[]}
      conteosPorEstado={conteos}
      conteosPorArea={conteos}
      totalDeAtrasados={0}
    />,
  );
  const plantilla = /--columnas-de-tabla:([^;"]+)/.exec(html)?.[1];
  if (!plantilla) throw new Error("la tabla no declara sus columnas");
  return plantilla.trim().split(" ");
};

describe("ListadoDeReportes, el ancho de las columnas", () => {
  // Cada fila es su propia rejilla: un ancho que dependa del texto
  // (`max-content`, `auto`) desalinearia las columnas entre filas.
  it("el folio y la fecha tienen un ancho fijo, igual en todas las filas", () => {
    const columnas = pistas();

    expect(columnas[0]).toMatch(/^\d+(\.\d+)?rem$/);
    expect(columnas.at(-1)).toMatch(/^\d+(\.\d+)?rem$/);
  });

  it("las columnas de texto variable siguen pudiendo encogerse", () => {
    const [, tipo, ubicacion, estado, area] = pistas();

    for (const pista of [tipo, ubicacion, estado, area]) {
      expect(pista).toMatch(/^minmax\(0,/);
    }
  });
});
