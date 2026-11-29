import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  enTransaccionParalela,
  limpiar,
  motul,
  owner,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion } from "@/shared/tenancy/withTenant";
import { crearCambiarEstadoDeReporte } from "./application/cambiarEstadoDeReporte";
import { comoReporteId, ReporteConObrasAbiertasError } from "./domain";
import { obrasAbiertasDeReporteSql } from "./infrastructure/obrasAbiertasDeReporteSql";
import { registroDeMovimientosSql } from "./infrastructure/registroDeMovimientosSql";
import { repositorioDeReportesSql } from "./infrastructure/repositorioDeReportesSql";
import {
  admin,
  estadoDe,
  moverObra,
  prepararReporteConObras,
  reporteConObra,
} from "./obrasDeReporteDePrueba";

/**
 * S4 de `reportes-y-obras-coherentes`: cerrar un reporte mientras se le
 * programa una obra. Sin bloquear la fila antes de contar, el cierre cuenta
 * cero obras -la nueva no confirmo-, su UPDATE espera a la otra transaccion y
 * despues pasa: queda una obra planificada bajo un reporte resuelto.
 *
 * El pool de integracion tiene una sola conexion (`vitest.config.ts`), asi que
 * la programacion corre en `enTransaccionParalela`: toma la fila del reporte
 * como la toma `programarObraDeReporte`, inserta la obra y confirma recien
 * cuando el cierre ya pidio el reporte.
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

const MARGEN_PARA_QUEDAR_ESPERANDO_MS = 200;

const senial = () => {
  let dar = () => {};
  const recibida = new Promise<void>((resolver) => {
    dar = resolver;
  });
  return { dar, recibida };
};

describe("S4: cerrar el reporte mientras se le programa una obra", () => {
  it("el cierre espera a la obra nueva, la cuenta y se rechaza", async () => {
    const { reporteId, obraId } = await reporteConObra("Comisaria Cruce");
    await moverObra(obraId, "CANCELADA");

    const programacionTieneElReporte = senial();
    const cierrePidioElReporte = senial();
    const cerrar = crearCambiarEstadoDeReporte({
      repositorio: {
        ...repositorioDeReportesSql,
        buscarPorId(tx, id, opciones) {
          cierrePidioElReporte.dar();
          return repositorioDeReportesSql.buscarPorId(tx, id, opciones);
        },
      },
      movimientos: registroDeMovimientosSql,
      obras: obrasAbiertasDeReporteSql,
    });

    const programacion = enTransaccionParalela(motul, async (tx) => {
      await tx`SELECT id FROM reportes WHERE id = ${reporteId} FOR UPDATE`;
      await tx`
        INSERT INTO intervenciones (ayuntamiento_id, tipo, estado,
          fecha_de_ocurrencia, lugar_id, reporte_id, descripcion,
          registrado_por_usuario_id)
        SELECT ayuntamiento_id, tipo, 'PLANIFICADA', fecha_de_ocurrencia,
               lugar_id, reporte_id, descripcion, registrado_por_usuario_id
          FROM intervenciones
         WHERE id = ${obraId}`;
      programacionTieneElReporte.dar();
      await cierrePidioElReporte.recibida;
      await new Promise((r) => setTimeout(r, MARGEN_PARA_QUEDAR_ESPERANDO_MS));
    });

    await programacionTieneElReporte.recibida;
    const cierre = cerrar(
      {
        id: comoReporteId(reporteId),
        estadoNuevo: "RESUELTO",
        motivoDeRechazo: null,
        folioDelOriginal: null,
      },
      admin(),
    );

    await expect(cierre).rejects.toBeInstanceOf(ReporteConObrasAbiertasError);
    await programacion;
    await expect(estadoDe(reporteId)).resolves.toBe("EN_ATENCION");
  });
});
