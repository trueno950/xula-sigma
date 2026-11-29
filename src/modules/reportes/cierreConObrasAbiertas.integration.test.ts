import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { limpiar, owner } from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion } from "@/shared/tenancy/withTenant";
import { ReporteConObrasAbiertasError } from "./domain";
import {
  cerrar,
  estadoDe,
  moverObra,
  prepararReporteConObras,
  reporteConObra,
} from "./obrasDeReporteDePrueba";

/**
 * S3 de `reportes-y-obras-coherentes`, contra Postgres real: un reporte con
 * obras planificadas o en ejecucion no se resuelve ni se rechaza. Antes se
 * cerraba igual y la obra seguia viva colgando de un reporte cerrado.
 */
beforeAll(prepararReporteConObras);

beforeEach(async () => {
  await owner`TRUNCATE revisiones_de_intervenciones, intervenciones, reportes, movimientos_de_reportes, folios_de_reportes`;
});

afterAll(async () => {
  await limpiar();
  await owner.end();
  await cerrarConexion();
});

describe("S3: un reporte con obras abiertas no se cierra", () => {
  it("resolverlo con una obra planificada se rechaza y el reporte no cambia", async () => {
    const { reporteId } = await reporteConObra("Comisaria Planificada");

    await expect(cerrar(reporteId, "RESUELTO")).rejects.toBeInstanceOf(
      ReporteConObrasAbiertasError,
    );
    await expect(estadoDe(reporteId)).resolves.toBe("EN_ATENCION");
  });

  it("rechazarlo con una obra en ejecucion tampoco se puede", async () => {
    const { reporteId, obraId } = await reporteConObra("Comisaria Ejecucion");
    await moverObra(obraId, "EN_EJECUCION");

    await expect(
      cerrar(reporteId, { rechazo: "FUERA_DE_COMPETENCIA" }),
    ).rejects.toBeInstanceOf(ReporteConObrasAbiertasError);
    await expect(estadoDe(reporteId)).resolves.toBe("EN_ATENCION");
  });

  it("con su obra cancelada, el reporte ya se puede rechazar", async () => {
    const { reporteId, obraId } = await reporteConObra("Comisaria Cancelada");
    await moverObra(obraId, "CANCELADA");

    await cerrar(reporteId, { rechazo: "INFORMACION_INSUFICIENTE" });

    await expect(estadoDe(reporteId)).resolves.toBe("RECHAZADO");
  });
});
