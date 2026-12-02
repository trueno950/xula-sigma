import { and, asc, eq, isNull, sql } from "drizzle-orm";
import type { LectorDeCargas } from "../application/puertosDeCombustible";
import { cargasDeCombustible, vehiculos } from "./esquema";
import { fotosDeLaFila } from "./fotosDeLaFila";

/** El dia civil de la carga: el servidor corre en UTC. */
const diaDeCarga = sql<string>`to_char(${cargasDeCombustible.cargadaEn} AT TIME ZONE 'America/Merida', 'YYYY-MM-DD')`;

export const lectorDeCargasSql: LectorDeCargas = {
  listar(tx, { vehiculoId }) {
    return (
      tx
        .select({
          id: cargasDeCombustible.id,
          vehiculoId: cargasDeCombustible.vehiculoId,
          numeroEconomico: vehiculos.numeroEconomico,
          litros: cargasDeCombustible.litros,
          km: cargasDeCombustible.km,
          folio: cargasDeCombustible.folio,
          cargadaEn: cargasDeCombustible.cargadaEn,
          diaDeCarga,
          fotos: fotosDeLaFila("carga_id", cargasDeCombustible.id),
          capturadoPorChofer: sql<boolean>`${cargasDeCombustible.registradoPorChoferId} IS NOT NULL`,
        })
        .from(cargasDeCombustible)
        .innerJoin(vehiculos, eq(vehiculos.id, cargasDeCombustible.vehiculoId))
        .where(
          and(
            isNull(cargasDeCombustible.anuladaEn),
            vehiculoId
              ? eq(cargasDeCombustible.vehiculoId, vehiculoId)
              : undefined,
          ),
        )
        // Por km y no por hora: `cargada_en` es el inicio de la transaccion, y
        // dos cargas que esperaron el lock de la unidad pueden guardarse con
        // las horas cruzadas. El km si sigue el orden real, porque no baja.
        .orderBy(
          asc(cargasDeCombustible.km),
          asc(cargasDeCombustible.cargadaEn),
        )
    );
  },
};
