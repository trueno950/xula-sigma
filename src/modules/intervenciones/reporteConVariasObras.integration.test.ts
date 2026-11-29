import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { limpiar, owner } from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion } from "@/shared/tenancy/withTenant";
import {
  estadoDeReporte,
  lugarDe,
  moverObra,
  movimientosDe,
  prepararFlujoDeObra,
  programar,
  reporteEn,
} from "./flujoDeObraDePrueba";

/**
 * S1 y S2 de `reportes-y-obras-coherentes`, contra Postgres real: un
 * reporte con varias obras se resuelve cuando ya no le queda ninguna abierta,
 * no cuando termina la primera.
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

const reporteConDosObras = async (nombre: string) => {
  const reporteId = await reporteEn("motul", await lugarDe("motul", nombre));
  const primera = await programar("motul", reporteId);
  const segunda = await programar("motul", reporteId);
  return { reporteId, primera, segunda };
};

const finalizar = async (id: string) => {
  await moverObra("motul", id, "EN_EJECUCION");
  await moverObra("motul", id, "FINALIZADA");
};

describe("S1: el reporte se resuelve cuando termina su ultima obra abierta", () => {
  it("terminar la primera de dos obras deja el reporte en atencion", async () => {
    const { reporteId, primera } = await reporteConDosObras("Comisaria Dos");

    await finalizar(primera);

    await expect(estadoDeReporte("motul", reporteId)).resolves.toBe(
      "EN_ATENCION",
    );
  });

  it("terminar la segunda lo resuelve, con un solo movimiento de cierre", async () => {
    const { reporteId, primera, segunda } =
      await reporteConDosObras("Comisaria Ambas");

    await finalizar(primera);
    await finalizar(segunda);

    await expect(estadoDeReporte("motul", reporteId)).resolves.toBe("RESUELTO");
    await expect(movimientosDe("motul", reporteId)).resolves.toEqual([
      { estadoAnterior: null, estadoNuevo: "RECIBIDO" },
      { estadoAnterior: "RECIBIDO", estadoNuevo: "EN_ATENCION" },
      { estadoAnterior: "EN_ATENCION", estadoNuevo: "RESUELTO" },
    ]);
  });
});

describe("S2: cancelar la ultima obra abierta", () => {
  it("con otra obra ya finalizada, resuelve el reporte", async () => {
    const { reporteId, primera, segunda } =
      await reporteConDosObras("Comisaria Mixta");

    await finalizar(primera);
    await moverObra("motul", segunda, "CANCELADA");

    await expect(estadoDeReporte("motul", reporteId)).resolves.toBe("RESUELTO");
  });

  it("si todas quedaron canceladas, el reporte sigue en atencion", async () => {
    const { reporteId, primera, segunda } = await reporteConDosObras(
      "Comisaria Canceladas",
    );

    await moverObra("motul", primera, "CANCELADA");
    await moverObra("motul", segunda, "CANCELADA");

    await expect(estadoDeReporte("motul", reporteId)).resolves.toBe(
      "EN_ATENCION",
    );
  });
});
