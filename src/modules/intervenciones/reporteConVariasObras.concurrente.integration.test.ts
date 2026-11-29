import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  enTransaccionParalela,
  limpiar,
  motul,
  owner,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion } from "@/shared/tenancy/withTenant";
import { crearCambiarEstadoDeIntervencion } from "./application";
import {
  adminDe,
  estadoDeReporte,
  lugarDe,
  moverObra,
  prepararFlujoDeObra,
  programar,
  reporteEn,
} from "./flujoDeObraDePrueba";
import {
  crearReportesParaObraPorReportes,
  repositorioDeIntervencionesSql,
} from "./infrastructure";

/**
 * S4 de `reportes-y-obras-coherentes`: dos obras del mismo reporte que se
 * finalizan a la vez. Sin bloquear el reporte, cada una cuenta a la otra
 * todavia abierta -su cambio no confirmo- y ninguna lo resuelve.
 *
 * El pool de integracion tiene una sola conexion (`vitest.config.ts`), asi que
 * la otra obra corre en `enTransaccionParalela`: la finaliza, toma la fila del
 * reporte como la tomaria su propio cierre y confirma recien cuando la primera
 * ya pidio el reporte. Con el bloqueo la primera espera esa confirmacion y
 * cuenta despues; sin el, cuenta mientras la otra sigue abierta.
 */
beforeAll(prepararFlujoDeObra);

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

describe("S4: dos obras que se finalizan a la vez", () => {
  it("la segunda cuenta despues de que la primera confirma, y el reporte queda resuelto", async () => {
    const reporteId = await reporteEn("motul", await lugarDe("motul", "Cruce"));
    const primera = await programar("motul", reporteId);
    const segunda = await programar("motul", reporteId);
    await moverObra("motul", primera, "EN_EJECUCION");
    await moverObra("motul", segunda, "EN_EJECUCION");

    const otraTieneElReporte = senial();
    const primeraPidioElReporte = senial();
    const reportes = crearReportesParaObraPorReportes();
    const finalizar = crearCambiarEstadoDeIntervencion({
      repositorio: repositorioDeIntervencionesSql,
      reportes: {
        de(tx, id) {
          primeraPidioElReporte.dar();
          return reportes.de(tx, id);
        },
        mover: reportes.mover,
      },
    });

    const otraObra = enTransaccionParalela(motul, async (tx) => {
      await tx`UPDATE intervenciones SET estado = 'FINALIZADA' WHERE id = ${segunda}`;
      await tx`SELECT id FROM reportes WHERE id = ${reporteId} FOR UPDATE`;
      otraTieneElReporte.dar();
      await primeraPidioElReporte.recibida;
      await new Promise((r) => setTimeout(r, MARGEN_PARA_QUEDAR_ESPERANDO_MS));
    });

    await otraTieneElReporte.recibida;
    await Promise.all([
      finalizar({ id: primera, estadoNuevo: "FINALIZADA" }, adminDe("motul")),
      otraObra,
    ]);

    await expect(estadoDeReporte("motul", reporteId)).resolves.toBe("RESUELTO");
  });
});
